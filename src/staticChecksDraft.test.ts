/**
 * @jest-environment node
 */
// Contrôles EX-14 du brouillon d'appel, déplacés de src/staticChecks.test.ts (066d, décision du
// porteur du 2026-12-02 : ce fichier était à 300 lignes). La recherche passe par `filesMatching`,
// sans changement de motif ni de liste (deux importeurs ajoutés, décidés) ; elle est éprouvée sur
// une arborescence fictive (contre-épreuve durable).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { tempDir } from '@/__fixtures__/backupFiles';
import { TEST_FILE, walkSources as walk } from '@/__fixtures__/sourceFiles';
import type { useDraftInProgress } from '@/hooks/useRollCall';

/** Fichiers de code de `root`/src gardés par `keep`, dont le texte répond à `pattern`, triés. */
const filesMatching = (root: string, pattern: RegExp, keep: (file: string) => boolean) =>
  walk(join(root, 'src'))
    .map((path) => relative(root, path))
    .filter(keep)
    .filter((file) => pattern.test(readFileSync(join(root, file), 'utf8')))
    .sort();

const DRAFT_READS = /draftsRepo|useDraft|draftRoute|useRollCallStart/;
/** Fichiers qui importent le dépôt ou un hook du brouillon (hors tests et dépôt lui-même). */
const draftReaders = (root: string) =>
  filesMatching(
    root,
    DRAFT_READS,
    (file) => !TEST_FILE.test(file) && file !== 'src/data/draftsRepo.ts',
  );

// EX-14 (revue de sécurité du 011) : appel, accueil, historique (057b), annuler et rétablir (066d).
const READERS_ALLOWED = [
  'src/hooks/useRollCall.ts',
  'src/hooks/useRollCallTarget.ts',
  'src/app/appel.tsx',
  // 055b : écritures de l'appel, découpées d'appel.tsx (décision du porteur du 2026-12-01).
  'src/hooks/useRollCallStatuses.ts',
  'src/ui/RollCallEntry.tsx',
  // Ticket 012b : seulement l'existence d'un appel en cours (pas de Bienvenue pendant un appel).
  'src/app/(tabs)/index.tsx',
  // 057b (porteur, 2026-12-01) : créneau et date de l'appel en cours, pour cacher « Annuler ».
  'src/app/(tabs)/historique.tsx',
  // 066d (porteur, 2026-12-02) : créneau, date et reprise de l'appel en cours, pour le texte du refus.
  'src/app/seances/annuler.tsx',
  // 066d (porteur, 2026-12-02) : créneau, date et reprise de l'appel en cours, pour le texte du refus.
  'src/ui/ClosedSession.tsx',
  // 085 (porteur, 2026-12-03, Q1) : existence seule d'un appel en cours, pour refuser le Nouvel
  // appel avant de créer son créneau.
  'src/app/appel-libre.tsx',
];

describe('Le code du dépôt respecte les contrôles du brouillon (EX-14)', () => {
  const root = join(__dirname, '..');

  // EX-14 (011) : aucune requête de statistiques ou d'historique ne lit le brouillon. Seuls nomment
  // ses tables : schéma, dépôt, enregistrement (groupes lus, 052a ; effacement), suppressions de
  // l'appel en cours (011b), sessionStatesRepo (054a, porteur : lit son existence, n'écrit pas).
  it('EX-14 seuls les fichiers autorisés nomment les tables du brouillon', () => {
    const allowed = [
      'src/data/migrations.ts',
      'src/data/draftsRepo.ts',
      'src/data/sessionRecord.ts',
      'src/data/seasonsRepo.ts',
      'src/data/slotsRepo.ts',
      'src/data/groupsRepo.ts',
      'src/data/membersRepo.ts',
      'src/data/sessionStatesRepo.ts',
      // 014 : valide une sauvegarde ; n'exporte que BACKUP_ALIAS et checkRows : rien du brouillon.
      'src/data/backupRows.ts',
      'src/data/draftGroupName.ts', // 014e : nom du groupe seul, pour confirmer une restauration.
    ];
    const naming = filesMatching(
      root,
      /roll_call_draft/,
      (file) => !TEST_FILE.test(file) && !file.startsWith('src/__fixtures__/'),
    );
    expect(naming.sort()).toEqual(allowed.sort());
  });

  it('EX-14 seuls l’appel, l’accueil, l’historique, annuler et rétablir importent le dépôt ou un hook du brouillon', () => {
    const reading = draftReaders(root);
    expect(reading.sort()).toEqual([...READERS_ALLOWED].sort());
  });
});

describe('Hook du brouillon d’annuler et rétablir (066d)', () => {
  // Plan validé par le porteur le 2026-12-02 (moindre privilège, comme le 057b) : créneau, date et
  // reprise possible de l'appel en cours, et l'état de la lecture ; rien d'autre.
  it('EX-14 il ne rend ni écriture, ni statut, ni identifiant de membre (type)', () => {
    type Read = ReturnType<typeof useDraftInProgress>;
    type Exposed = keyof Read | keyof NonNullable<Read['inProgress']>;
    type Forbidden = Exclude<
      Exposed,
      'inProgress' | 'loaded' | 'loadFailed' | 'slotId' | 'date' | 'resumable'
    >;
    const onlyAllowed: [Forbidden] extends [never] ? true : false = true;
    expect(onlyAllowed).toBe(true);
  });

  // Revue de sécurité du 066d : type exact, qui attrape aussi une fuite par union de types.
  it('EX-14 son type est exactement créneau, date, reprise et état de la lecture (type)', () => {
    type Equals<A, B> =
      (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
    type Expected = {
      inProgress: { slotId: number | null; date: string; resumable: boolean } | null;
      loaded: boolean;
      loadFailed: boolean;
    };
    const exact: Equals<ReturnType<typeof useDraftInProgress>, Expected> = true;
    expect(exact).toBe(true);
  });
});

describe('Contre-épreuve du contrôle des importeurs du brouillon (066d)', () => {
  const READER = "import { useDraftInProgress } from '@/hooks/useRollCall';\n";
  /** Arborescence fictive : chaque fichier autorisé, plus `extra`, importe un hook du brouillon. */
  const fictive = (extra: string[]) => {
    const dir = tempDir();
    for (const file of [...READERS_ALLOWED, ...extra, 'src/ui/Neutre.tsx']) {
      mkdirSync(dirname(dir.path(file)), { recursive: true });
      writeFileSync(dir.path(file), file === 'src/ui/Neutre.tsx' ? 'export {};\n' : READER);
    }
    return dir;
  };

  it('EX-14 arborescence fictive aux seuls importeurs autorisés : le contrôle passe', () => {
    const dir = fictive([]);
    try {
      expect(draftReaders(dir.path(''))).toEqual([...READERS_ALLOWED].sort());
    } finally {
      dir.remove();
    }
  });

  it('EX-14 un importeur non décidé fait échouer le contrôle', () => {
    const dir = fictive(['src/ui/Intrus.tsx']);
    try {
      const reading = draftReaders(dir.path(''));
      expect(reading).toContain('src/ui/Intrus.tsx');
      expect(() => expect(reading).toEqual([...READERS_ALLOWED].sort())).toThrow();
    } finally {
      dir.remove();
    }
  });
});
