// Aperçu de l'import (ticket 044e, SEC-06) : un nom de groupe inconnu qui contient un caractère
// invisible n'est jamais affiché (décision du porteur du 2026-11-28). Vrai hook et vraie base
// node:sqlite (base fictive, SEC-13) ; seuls le sélecteur et la lecture du fichier sont imités.
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { char } from '@/__fixtures__/codePoints';
import { type ImportDb, importDb } from '@/__fixtures__/importDb';
import Apercu from '@/app/import/apercu';
import ImportStart from '@/app/import/index';
import ImportResult from '@/app/import/resultat';
import Members from '@/app/membres/index';
import { RootStack } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { log } from '@/data/log';
import { importSession } from '@/hooks/importSession';

let mockDb: Db | null = null;
let mockBytes: Uint8Array = new Uint8Array();
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoFiles', () => ({
  expoImportPicker: () => ({
    pick: async () => ({ path: '/cache/DocumentPicker/membres.csv' }),
    removePicked: async () => undefined,
    clearPicked: async () => undefined,
  }),
  readFileBytes: async () => ({ bytes: mockBytes }),
}));

const t = labels.memberImport;
const routes = {
  _layout: RootStack,
  'membres/index': Members,
  'import/index': ImportStart,
  'import/apercu': Apercu,
  'import/resultat': ImportResult,
};
/** Fichier d'un en-tête et de lignes, cellules séparées par `;`, fins de ligne CRLF. */
const file = (...lines: string[]) => new TextEncoder().encode(`${lines.join('\r\n')}\r\n`);
const button = (name: string) => screen.findByRole('button', { name });
const RLO = char(0x202e);
const INVISIBLE = 'Nom de groupe avec un caractère invisible : importé sans groupe';

const chooseFile = async (bytes: Uint8Array) => {
  mockBytes = bytes;
  await renderRouter(routes, { initialUrl: '/membres' });
  await fireEvent.press(await button(t.open));
  await fireEvent.press(await button(t.choose));
};

/** Aucun texte affiché ne contient le nom lu ni le caractère U+202E. */
const noneShown = (...parts: string[]) => {
  for (const part of parts) expect(screen.queryAllByText(part, { exact: false })).toHaveLength(0);
};

let base: ImportDb;
beforeEach(async () => {
  jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 28, 18, 0) });
  base = await importDb();
  mockDb = base.db;
});
afterEach(async () => {
  importSession.clear();
  jest.useRealTimers();
  mockDb = null;
  await base.db.close();
});

describe('SEC-06 aperçu de l’import : nom de groupe avec un caractère invisible', () => {
  it('SEC-06 groupe inconnu avec U+202E : nom non affiché, texte de remplacement', async () => {
    await chooseFile(
      file('nom;prenom;groupe', `Morel;Zoé;Poussins${RLO}idercrem`, 'Petit;Noé;Poussin mardi'),
    );
    expect(await screen.findByText('Groupes introuvables')).toBeTruthy();
    expect(screen.getByText('Ligne 2')).toBeTruthy();
    expect(screen.getByText(INVISIBLE)).toBeTruthy();
    noneShown('idercrem', RLO);
    // Un nom de groupe inconnu sans caractère invisible reste affiché.
    expect(screen.getByText('Ligne 3')).toBeTruthy();
    expect(screen.getByText('« Poussin mardi » : importé sans groupe')).toBeTruthy();
    expect(await button('Importer 2 membres')).toBeTruthy();
  });

  it('SEC-06 doublon gardé au groupe avec U+202E : même texte, sans nom', async () => {
    await chooseFile(file('nom;prenom;groupe', `Garcia;Léo;Poussins${RLO}idercrem`));
    const [box] = await screen.findAllByRole('checkbox', { name: 'Ignorer Léo Garcia' });
    // Doublon ignoré (par défaut) : rien sous le doublon ; la ligne n'est pas « introuvable ».
    expect(screen.queryByText(INVISIBLE)).toBeNull();
    await fireEvent.press(box as never);
    expect(await screen.findByText(INVISIBLE)).toBeTruthy();
    noneShown('idercrem', RLO, 'introuvable :');
    expect(await button('Importer 1 membre')).toBeTruthy();
  });

  it('SEC-06 saut de ligne ou tabulation dans la cellule groupe : nom remis sur une ligne', async () => {
    const [lf, cr, tab] = [char(0x0a), char(0x0d), char(0x09)];
    await chooseFile(
      file(
        'nom;prenom;groupe',
        `Morel;Zoé;"Poussins${cr}${lf}mardi"`,
        `Petit;Noé;"Poussins${tab}jeudi"`,
        `Roux;Léa;"Poussins${lf}${RLO}idercrem"`,
      ),
    );
    expect(await screen.findByText('« Poussins mardi » : importé sans groupe')).toBeTruthy();
    expect(screen.getByText('« Poussins jeudi » : importé sans groupe')).toBeTruthy();
    // Un autre invisible avec le saut de ligne : texte de remplacement, une seule fois.
    expect(screen.getAllByText(INVISIBLE)).toHaveLength(1);
    noneShown('idercrem', RLO);
  });

  it('SEC-06 doublon gardé, groupe sur deux lignes : nom affiché sur une ligne', async () => {
    await chooseFile(file('nom;prenom;groupe', `Garcia;Léo;"Poussin${char(0x0a)}mercredi"`));
    const [box] = await screen.findAllByRole('checkbox', { name: 'Ignorer Léo Garcia' });
    await fireEvent.press(box as never);
    expect(
      await screen.findByText('« Poussin mercredi » introuvable : importé sans groupe'),
    ).toBeTruthy();
    expect(screen.queryByText(INVISIBLE)).toBeNull();
  });

  it('ABS-04 aucun nom de groupe lu dans le journal', async () => {
    await chooseFile(file('nom;prenom;groupe', `Morel;Zoé;Poussins${RLO}idercrem`));
    expect(await screen.findByText(INVISIBLE)).toBeTruthy();
    expect(JSON.stringify(jest.mocked(log).mock.calls)).not.toContain('idercrem');
  });

  // Ticket 044h : vert avant le changement, car l'import ne retient pas une cellule sans
  // caractère visible (Q2, porteur, 2026-11-29) ; il garde la règle de l'écran.
  it.each([
    ['U+0301', 0x0301],
    ['U+200D', 0x200d],
    ['U+2800', 0x2800],
  ])('SEC-06 cellule groupe faite de %s seul : sans groupe, sans signal', async (_, code) => {
    await chooseFile(file('nom;prenom;groupe', `Morel;Zoé;${char(code)}`, 'Petit;Noé;'));
    expect(await button('Importer 2 membres')).toBeTruthy();
    noneShown(char(code), 'introuvable', 'importé sans groupe');
  });

  it('SEC-06 groupe « Zoë » en NFD inconnu : nom affiché, signalé introuvable', async () => {
    const nfd = `Zoe${char(0x0308)}`;
    await chooseFile(file('nom;prenom;groupe', `Morel;Zoé;${nfd}`));
    expect(await screen.findByText('Groupe introuvable')).toBeTruthy();
    expect(screen.getByText(`« ${nfd} » : importé sans groupe`)).toBeTruthy();
    expect(await button('Importer 1 membre')).toBeTruthy();
  });

  // Revue du 044h : la cellule entière a un caractère visible, mais pas la partie affichée
  // (100 premiers points de code) : texte de remplacement.
  it.each([
    ['U+0301', 0x0301],
    ['U+200D', 0x200d],
  ])(
    'SEC-06 cent %s puis « A » : partie affichée sans caractère visible, nom masqué',
    async (_, code) => {
      const group = `${char(code).repeat(100)}A`;
      await chooseFile(file('nom;prenom;groupe', `Morel;Zoé;${group}`));
      expect(await screen.findByText(INVISIBLE)).toBeTruthy();
      noneShown(char(code));
      expect(await button('Importer 1 membre')).toBeTruthy();
    },
  );
});
