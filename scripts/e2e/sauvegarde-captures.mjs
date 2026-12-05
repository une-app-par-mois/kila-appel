// Sauvegarde fictive des captures de la fiche Play (ticket 101), lancée par scripts/store-android.sh :
//   node --experimental-transform-types scripts/e2e/sauvegarde-captures.mjs <fichier.db> <AAAA-MM-JJ> <HH:MM>
// Trois groupes aux noms neutres : « Groupe du <jour> » (le jour de l'appareil, 16 membres, un
// créneau de 90 min qui commence à l'heure pile en cours : la séance est « En cours »), « Groupe du
// <jour -3> » (6 membres) et « Adultes » (4 membres), et huit semaines d'appels passés.
// Noms fictifs seulement, sans date de naissance ni contact (SEC-13) ; aucun fichier versionné.
// Même code que l'appli (src/data/), même crochet « @/ » que scripts/e2e/sauvegarde-fictive.mjs.
import { existsSync } from 'node:fs';
import * as nodeModule from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');

if (typeof nodeModule.registerHooks !== 'function') {
  console.error(
    `Node 22.15 ou plus récent est nécessaire (version actuelle : ${process.version}).`,
  );
  process.exit(1);
}
nodeModule.registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith('@/')) return next(specifier, context);
    const base = join(SRC, specifier.slice(2));
    const file = [`${base}.ts`, join(base, 'index.ts')].find((path) => existsSync(path));
    if (file === undefined) return next(specifier, context);
    return { url: pathToFileURL(file).href, format: 'module-typescript', shortCircuit: true };
  },
});

const [target, today, now] = process.argv.slice(2);
if (
  target === undefined ||
  !/^\d{4}-\d{2}-\d{2}$/.test(today ?? '') ||
  !/^([01]\d|2[0-3]):[0-5]\d$/.test(now ?? '')
) {
  console.error('Usage : sauvegarde-captures.mjs <fichier.db> <AAAA-MM-JJ> <HH:MM>');
  process.exit(2);
}

const { seasonContaining } = await import('@/__fixtures__/e2eBackup');
const { exportBackup } = await import('@/data/backup');
const { groupsRepo } = await import('@/data/groupsRepo');
const { membersRepo } = await import('@/data/membersRepo');
const { openNodeDb } = await import('@/data/nodeDb');
const { prepareDatabase } = await import('@/data/open');
const { seasonsRepo } = await import('@/data/seasonsRepo');
const { sessionsRepo } = await import('@/data/sessionsRepo');
const { slotsRepo } = await import('@/data/slotsRepo');
const { dayNumber, isoFromDay, weekdayOfDate } = await import('@/domain/occurrences');

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const SURNAMES = ['Exemple', 'Fictif', 'Modèle', 'Essai', 'Témoin', 'Démo'];
const FIRST = [
  ...['Alix', 'Sam', 'Lou', 'Noa', 'Eden', 'Inès', 'Rémi', 'Jade', 'Malo', 'Léna', 'Yanis'],
  ...['Chloé', 'Nina', 'Théo', 'Maya', 'Adam', 'Léon', 'Rose', 'Iris', 'Gabin', 'Lila'],
  ...['Oscar', 'Clara', 'Marc', 'Anne', 'Paul'],
];
const shift = (iso, n) => isoFromDay(dayNumber(iso) + n);
const weekday = weekdayOfDate(today);
const other = ((weekday + 3) % 7) + 1; // trois jours avant
const plan = [
  { name: `Groupe du ${DAYS[weekday - 1]}`, size: 16, offset: 0 },
  { name: `Groupe du ${DAYS[other - 1]}`, size: 6, offset: 3 },
  { name: 'Adultes', size: 4, offset: 2 }, // le jour d'avant-hier
];
// Statuts réguliers et variés (environ 3 présents sur 4) : ni hasard, ni personne de réel.
const OTHER_STATUS = ['absent', 'late', 'excused', 'absent'];
const statusOf = (member, week) =>
  (member * 5 + week * 3) % 11 < 8 ? 'present' : OTHER_STATUS[(member + week) % 4];

const db = await prepareDatabase(openNodeDb());
try {
  const season = seasonContaining(today);
  await seasonsRepo(db).createFirst(season);
  const active = await seasonsRepo(db).getActive();
  if (active === null) throw new Error('Saison fictive absente');
  let next = 0;
  const groups = [];
  for (const group of plan) {
    const id = await groupsRepo(db).create(active.id, group.name);
    const members = [];
    for (let i = 0; i < group.size; i += 1, next += 1) {
      const name = { firstName: FIRST[next], lastName: SURNAMES[next % SURNAMES.length] };
      members.push(
        await membersRepo(db).create(
          { ...name, birthDate: null },
          { groupId: id, today, startDate: season.startDate },
        ),
      );
    }
    groups.push({ ...group, id, members });
  }
  const start = `${now.slice(0, 2)}:00`;
  const [call] = groups;
  const slot = { place: 'Gymnase', name: null, weekday, startTime: start, durationMin: 90 };
  await slotsRepo(db).create(active.id, { ...slot, groupIds: [call.id] }, today);
  for (const group of groups) {
    for (let week = 1; week <= 8; week += 1) {
      // Le jour du groupe : sa dernière occurrence avant aujourd'hui, puis une par semaine.
      const date = shift(today, group.offset === 0 ? -7 * week : -group.offset - 7 * (week - 1));
      if (date < season.startDate || date >= today) continue;
      await sessionsRepo(db, today).recordCall(
        {
          slotId: null,
          groupIds: [group.id],
          date,
          startTime: group.offset === 0 ? start : '18:00',
          statuses: group.members.map((memberId, i) => ({ memberId, status: statusOf(i, week) })),
          comment: null,
        },
        '23:59',
      );
    }
  }
  await exportBackup(db, resolve(target), today);
} finally {
  await db.close();
}
