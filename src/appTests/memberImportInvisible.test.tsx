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

  it('ABS-04 aucun nom de groupe lu dans le journal', async () => {
    await chooseFile(file('nom;prenom;groupe', `Morel;Zoé;Poussins${RLO}idercrem`));
    expect(await screen.findByText(INVISIBLE)).toBeTruthy();
    expect(JSON.stringify(jest.mocked(log).mock.calls)).not.toContain('idercrem');
  });
});
