/**
 * @jest-environment node
 */
// Ticket 101 : fiche Google Play de `com.jitavision.presence` (mise à jour, ADR-010), rangée dans
// `store/android/`. Ce test est la liste des fichiers et des tailles exigées :
//   fr-FR/title.txt (30 caractères au plus), short-description.txt (80), full-description.txt
//   (4 000), review-notes.txt (notes pour la revue, « Accès à l'appli ») ;
//   feature-graphic.png : 1024x500, PNG 24 bits sans alpha ; icon-512.png : 512x512, PNG 32 bits ;
//   captures/telephone-*.png : au moins 4, 1080x1920 (9:16), sans alpha ;
//   captures/tablette-*.png : au moins 4, 9:16, côtés de 1 080 à 7 680 px, sans alpha.
// Règles de l'aide Play Console relues le 2026-12-04 (rapport des côtés strictement sous 2:1,
// 9:16 pour les recommandations ; grands écrans : 9:16, de 1 080 à 7 680 px).
const fs = require('node:fs');
const { join } = require('node:path');

const STORE = join(__dirname, '..', 'store', 'android');
const text = (name) => fs.readFileSync(join(STORE, 'fr-FR', name), 'utf8').trim();
// Play compte les caractères, pas les octets : « é » ou « ’ » comptent pour un.
const length = (value) => [...value].length;

// En-tête IHDR d'un PNG : largeur, hauteur, type de couleur (2 : RVB, 6 : RVBA).
function png(path) {
  const bytes = fs.readFileSync(path);
  expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), color: bytes[25] };
}

describe('101 textes de la fiche Play', () => {
  it('101 titre : celui choisi par le porteur, 30 caractères au plus', () => {
    expect(text('title.txt')).toBe('Ki&La : appel et présences');
    expect(length(text('title.txt'))).toBeLessThanOrEqual(30);
  });

  it('101 longueurs : description courte 80, longue 4 000, notes de revue non vides', () => {
    expect(length(text('short-description.txt'))).toBeLessThanOrEqual(80);
    expect(length(text('short-description.txt'))).toBeGreaterThan(20);
    expect(length(text('full-description.txt'))).toBeLessThanOrEqual(4000);
    expect(length(text('review-notes.txt'))).toBeGreaterThan(100);
  });

  it('101 ABS-01 ABS-02 hors ligne, sans compte, aucune donnée collectée', () => {
    const full = text('full-description.txt');
    expect(full).toMatch(/100 % hors ligne/);
    expect(full).toMatch(/[Aa]ucun compte/);
    expect(full).toMatch(/[Aa]ucune donnée (n’est )?collectée/);
    expect(text('short-description.txt')).toMatch(/hors ligne/);
  });

  it('101 ABS-06 SEC-09 l’avertissement de l’écran Sauvegarde est repris au caractère près', () => {
    const { backup } = require('../src/config/libelles/donnees').donnees;
    expect(text('full-description.txt')).toContain(
      `${backup.warningTitle}. ${backup.warningBefore}${backup.warningStrong}${backup.warningAfter}`,
    );
  });

  it('101 notes de revue : aucun compte, les étapes, et l’absence d’Internet expliquée', () => {
    const notes = text('review-notes.txt');
    expect(notes).toMatch(/[Aa]ucun compte/);
    for (const step of ['Bienvenue', 'groupe', 'membre', 'appel']) expect(notes).toContain(step);
    expect(notes).toMatch(/Internet/);
  });

  it('101 statuts de l’appel et public : phrases décidées par le porteur (2026-12-04)', () => {
    const full = text('full-description.txt');
    expect(full).toContain(
      'Tous les membres sont présents au départ ; chaque appui passe au statut suivant : Absent, Retard, Excusé.',
    );
    expect(full).toContain(
      'Ki&La s’adresse aux encadrants. Les membres du groupe n’utilisent pas l’appli.',
    );
  });

  it('101 textes neutres : ni âge, ni périscolaire, ni classement ou podium', () => {
    for (const name of ['short-description.txt', 'full-description.txt', 'review-notes.txt']) {
      expect(text(name)).not.toMatch(/\bans\b|périscolaire|classement|podium|enfant/i);
    }
  });

  it('101 rien sur la reprise des données (114), aucune formule interdite par Play', () => {
    for (const name of ['title.txt', 'short-description.txt', 'full-description.txt']) {
      const value = text(name);
      expect(value).not.toMatch(/reprise|ancienne version|\.jvpresence/i);
      expect(value).not.toMatch(
        /meilleur|n°\s?1|gratuit|nouveau|promo|remise|télécharge[rz]|installe[rz]/i,
      );
      expect(value).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

// Ticket 114 : « Quoi de neuf » de la 2.0.0, texte décidé par le porteur le 2026-12-04.
describe('114 notes de version (Quoi de neuf)', () => {
  it('114 500 caractères au plus, nouveau nom et sauvegarde à faire', () => {
    const notes = text('release-notes.txt');
    expect(length(notes)).toBeLessThanOrEqual(500);
    expect(notes).toContain('Ki&La');
    expect(notes).toContain('sauvegarde');
    expect(notes).not.toMatch(/chiffr|\p{Extended_Pictographic}/iu);
    // Texte exact, relu mot à mot par le porteur : tout changement se relit (revue du 114).
    expect(notes).toBe(
      '« presence » devient Ki&La : même application, nouveau nom, nouvel écran d’appel. Vos données sont reprises automatiquement au premier lancement, sur le téléphone, sans rien envoyer. Après la mise à jour, faites une sauvegarde dans Ki&La (Paramètres, « Sauvegarde et restauration ») et rangez-la en lieu sûr. Les sauvegardes de l’ancienne version se restaurent dans Ki&La. Toujours 100 % hors ligne, sans compte.',
    );
  });

  it('114 le chemin cité est le vrai libellé de Paramètres', () => {
    const { commun } = require('../src/config/libelles/commun');
    expect(text('release-notes.txt')).toContain(`Paramètres, « ${commun.settings.backup} »`);
  });
});

// Sauvegarde propre aux captures (décision changée après contradiction) : écrite par
// scripts/e2e/sauvegarde-captures.mjs, relue ici avec node:sqlite.
describe('101 sauvegarde fictive des captures', () => {
  const { DatabaseSync } = require('node:sqlite');
  const { spawnSync } = require('node:child_process');
  const { tmpdir } = require('node:os');
  let dir;
  beforeEach(() => {
    dir = fs.mkdtempSync(join(tmpdir(), 'sauvegarde-captures-'));
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (...args) =>
    spawnSync(
      process.execPath,
      [
        '--experimental-transform-types',
        '--disable-warning=ExperimentalWarning',
        join(__dirname, 'e2e', 'sauvegarde-captures.mjs'),
        ...args,
      ],
      { encoding: 'utf8', timeout: 60_000 },
    );

  it('101 groupes neutres, 16 membres dans le groupe du jour, créneau de 90 min à l’heure pile', () => {
    const file = join(dir, 'captures.db');
    const r = write(file, '2026-12-04', '14:07');
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
    const db = new DatabaseSync(file, { readOnly: true });
    const groups = db.prepare('SELECT name FROM groups ORDER BY id').all();
    expect(groups.map((g) => g.name)).toEqual(['Groupe du vendredi', 'Groupe du mardi', 'Adultes']);
    const slots = db.prepare('SELECT weekday, start_time, duration_min FROM slots').all();
    expect(slots.map((s) => ({ ...s }))).toEqual([
      { weekday: 5, start_time: '14:00', duration_min: 90 },
    ]);
    const count = (sql) => Number(Object.values(db.prepare(sql).get())[0]);
    expect(count('SELECT COUNT(*) FROM enrollments WHERE group_id = 1')).toBe(16);
    expect(count('SELECT COUNT(*) FROM members')).toBe(26);
    expect(count('SELECT COUNT(*) FROM sessions')).toBeGreaterThanOrEqual(15);
    expect(count("SELECT COUNT(*) FROM attendances WHERE status <> 'present'")).toBeGreaterThan(10);
    const names = db.prepare('SELECT first_name, last_name, birth_date FROM members').all();
    for (const m of names) {
      expect(m.last_name).toMatch(/^(Exemple|Fictif|Modèle|Essai|Témoin|Démo)$/);
      expect(m.birth_date).toBeNull();
    }
    db.close();
  });

  it('101 refuse une date ou une heure illisible', () => {
    expect(write(join(dir, 'a.db'), '04/12/2026', '14:07').status).toBe(2);
    expect(write(join(dir, 'b.db'), '2026-12-04', '14h').status).toBe(2);
  });
});

describe('101 visuels de la fiche Play', () => {
  it('101 visuel principal 1024x500 sans alpha, icône 512x512 avec alpha', () => {
    expect(png(join(STORE, 'feature-graphic.png'))).toEqual({ width: 1024, height: 500, color: 2 });
    expect(png(join(STORE, 'icon-512.png'))).toEqual({ width: 512, height: 512, color: 6 });
  });

  const captures = (prefix) =>
    fs
      .readdirSync(join(STORE, 'captures'))
      .filter((name) => name.startsWith(`${prefix}-`) && name.endsWith('.png'))
      .map((name) => png(join(STORE, 'captures', name)));

  it('101 au moins 4 captures téléphone, 1080x1920 (9:16), sans alpha', () => {
    const phone = captures('telephone');
    expect(phone.length).toBeGreaterThanOrEqual(4);
    for (const shot of phone) expect(shot).toEqual({ width: 1080, height: 1920, color: 2 });
  });

  it('101 au moins 4 captures tablette, 9:16, de 1 080 à 7 680 px, sans alpha', () => {
    const tablet = captures('tablette');
    expect(tablet.length).toBeGreaterThanOrEqual(4);
    for (const shot of tablet) {
      expect(shot.width * 16).toBe(shot.height * 9);
      expect(shot.width).toBeGreaterThanOrEqual(1080);
      expect(shot.height).toBeLessThanOrEqual(7680);
      expect(shot.color).toBe(2);
    }
  });
});
