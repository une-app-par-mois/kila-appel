// Écrans des licences (tickets 006e et 097, EX-42), sur les registres générés
// src/config/licences.json (appli) et src/config/licences-natives.json (bibliothèques Android).
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Licence from '@/app/licences/[index]';
import Licences from '@/app/licences/index';
import { tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import registry from '@/config/licences.json';
import natives from '@/config/licences-natives.json';

jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => null }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = { ...tabRoutes, 'licences/index': Licences, 'licences/[index]': Licence };
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const t = labels.licences;
type Entry = (typeof registry)[number];
/** Entrée du registre réel qui vérifie la condition ; le test échoue s'il n'y en a pas. */
const entryWhere = (test: (e: Entry) => boolean): Entry => {
  const entry = registry.find(test);
  if (!entry) throw new Error('Entrée attendue absente du registre');
  return entry;
};

describe('Licences embarquées (EX-42)', () => {
  it('Paramètres › À propos › Licences mène à la liste', async () => {
    const router = await open('/parametres');
    expect(await screen.findByText(labels.settings.about)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: labels.settings.licences }));
    expect(router.getPathname()).toBe('/licences');
  });

  it('liste chaque entrée du registre (polices comprises), lisible hors ligne', async () => {
    await open('/licences');
    expect(await screen.findByText(t.generated)).toBeTruthy();
    for (const entry of registry) {
      expect(screen.getByText(entry.name)).toBeTruthy();
    }
    expect(screen.getByText('IBM Plex Sans, IBM Plex Mono')).toBeTruthy();
  });

  it('un appui ouvre le texte complet de la licence', async () => {
    const entry = entryWhere((e) => e.name === 'react');
    await open('/licences');
    await fireEvent.press(
      await screen.findByRole('button', { name: `react, ${t.subtitle(entry)}` }),
    );
    expect(await screen.findByRole('header', { name: 'react' })).toBeTruthy();
    expect(screen.getByText(entry.text ?? '')).toBeTruthy();
  });

  it('un paquet sans fichier de licence : licence et auteur, avec un message', async () => {
    const entry = entryWhere((e) => e.text === null);
    const index = registry.indexOf(entry);
    await open(`/licences/${index}`);
    expect(
      await screen.findByText(
        t.missingText(entry.license, 'author' in entry ? entry.author : undefined),
      ),
    ).toBeTruthy();
  });

  it('EX-42 deux sections : Appli, puis Bibliothèques Android, chacune complète', async () => {
    await open('/licences');
    expect(await screen.findByRole('header', { name: t.appSection })).toBeTruthy();
    expect(screen.getByRole('header', { name: t.nativeSection })).toBeTruthy();
    for (const library of natives.libraries) {
      expect(screen.getAllByText(library.name).length).toBeGreaterThan(0);
    }
  });

  it('CONFORMITE §7 publicsuffixes.gz d’okhttp sur une ligne à part, sous MPL-2.0 (Q1 du 097)', async () => {
    const file = natives.libraries.find((l) => l.license === 'MPL-2.0');
    expect(file?.name).toBe(
      'com.squareup.okhttp3:okhttp/okhttp3/internal/publicsuffix/publicsuffixes.gz',
    );
    if (!file) return;
    await open(`/licences/android-${natives.libraries.indexOf(file)}`);
    expect(await screen.findByText(t.nativeDetailSubtitle(file))).toBeTruthy();
    expect(t.nativeSubtitle(file)).toBe('Mozilla Public License 2.0');
    expect(screen.getByText(/^Mozilla Public License Version 2\.0/)).toBeTruthy();
  });

  it('EX-42 le détail d’une bibliothèque Android montre sa licence, sa version et sa NOTICE', async () => {
    const library = natives.libraries.find((l) => l.notice !== undefined);
    if (!library?.notice) throw new Error('Bibliothèque avec NOTICE attendue');
    const licences: Record<string, string> = natives.licences;
    const text = licences[library.license];
    if (!text) throw new Error('Texte de licence attendu');
    await open('/licences');
    await fireEvent.press(
      await screen.findByRole('button', {
        name: `${library.name}, ${t.nativeSubtitle(library)}`,
      }),
    );
    expect(await screen.findByRole('header', { name: library.name })).toBeTruthy();
    expect(screen.getByText(t.nativeDetailSubtitle(library))).toBeTruthy();
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByRole('header', { name: t.notice })).toBeTruthy();
    expect(screen.getByText(library.notice)).toBeTruthy();
  });

  it('EX-42 une bibliothèque sans NOTICE : la licence seule, titulaire dans le sous-titre', async () => {
    const library = natives.libraries.find((l) => l.notice === undefined && l.holder);
    if (!library?.holder) throw new Error('Bibliothèque sans NOTICE attendue');
    await open(`/licences/android-${natives.libraries.indexOf(library)}`);
    expect(await screen.findByText(t.nativeDetailSubtitle(library))).toBeTruthy();
    expect(t.nativeDetailSubtitle(library)).toContain(library.holder);
    expect(screen.queryByRole('header', { name: t.notice })).toBeNull();
  });

  it('EX-42 texte de licence absent du registre Android : licence et titulaire, avec un message', async () => {
    const library = natives.libraries.find((l) => l.license === 'MIT' && l.holder);
    if (!library?.holder) throw new Error('Bibliothèque MIT attendue');
    const texts: Record<string, string | undefined> = natives.licences;
    const saved = texts.MIT;
    delete texts.MIT; // registre modifié pour ce seul test, rétabli ensuite
    try {
      await open(`/licences/android-${natives.libraries.indexOf(library)}`);
      expect(await screen.findByText(t.missingText('MIT', library.holder))).toBeTruthy();
    } finally {
      texts.MIT = saved;
    }
  });

  it.each([
    '999',
    '-1',
    'abc',
    '1.5',
    '0x1',
    '1e1',
    ' 1',
    '%20',
    'android-',
    'android-999',
    'android-1.5',
    'android--1',
    'Android-1',
  ])('une adresse invalide (%s) : introuvable', async (index) => {
    await open(`/licences/${index}`);
    expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
  });
});
