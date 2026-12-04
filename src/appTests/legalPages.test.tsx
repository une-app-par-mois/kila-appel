// Pages légales lisibles hors ligne (ticket 095, EX-40, EX-41, EX-43) : Paramètres › À propos,
// une page par document, et le lien « Lire la version en ligne » qui ouvre le navigateur du système
// par Linking.openURL(pageUrl(id)) seulement (décision datée du porteur du 2026-12-03, ABS-01).
import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Linking } from 'react-native';
import LegalPage from '@/app/legal/[doc]';
import { tabRoutes } from '@/appTests/tabRoutes';
import { legalNotice, publisher } from '@/config/legal/legalNotice';
import { privacy } from '@/config/legal/privacy';
import { pageUrl, siteBaseUrl } from '@/config/legal/site';
import { terms } from '@/config/legal/terms';
import type { LegalDocument, LegalPageId } from '@/config/legal/types';
import { labels } from '@/config/libelles';
import { log } from '@/data/log';

jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => null }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = { ...tabRoutes, 'legal/[doc]': LegalPage };
const open = (initialUrl: string) => renderRouter(routes, { initialUrl });
const s = labels.settings;
const l = labels.legal;

const PAGES: [LegalPageId, string, LegalDocument][] = [
  ['privacy', s.privacy, privacy],
  ['terms', s.terms, terms],
  ['notice', s.notice, legalNotice],
];

// Linking.openURL est déjà une simulation de jest (preset react-native) : compteurs remis à zéro.
beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

describe('EX-40 EX-41 EX-43 lignes d’« À propos »', () => {
  it('quatre lignes dans l’ordre : Confidentialité, Conditions, Mentions légales, Licences', async () => {
    await open('/parametres');
    expect(await screen.findByText(s.about)).toBeTruthy();
    const names = screen
      .getAllByRole('button')
      .map((b) => b.props.accessibilityLabel as string | undefined);
    const rows = [s.privacy, s.terms, s.notice, s.licences];
    const first = names.indexOf(s.privacy);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(names.slice(first, first + rows.length)).toEqual(rows);
  });

  it.each(PAGES)('la ligne mène à /legal/%s', async (id, title) => {
    const router = await open('/parametres');
    await fireEvent.press(await screen.findByRole('button', { name: title }));
    expect(router.getPathname()).toBe(`/legal/${id}`);
  });
});

describe('EX-40 EX-41 EX-43 contenu de chaque page, lisible hors ligne', () => {
  it.each(PAGES)(
    '%s : titre, « Version du JJ/MM/AAAA », sections et texte',
    async (id, title, doc) => {
      await open(`/legal/${id}`);
      expect(await screen.findByRole('header', { name: title })).toBeTruthy();
      const [year, month, day] = doc.version.split('-');
      expect(screen.getByText(`Version du ${day}/${month}/${year}`)).toBeTruthy();
      // NF-06 : chaque titre de section est lu comme un titre.
      for (const section of doc.sections) {
        expect(screen.getByRole('header', { name: section.title })).toBeTruthy();
      }
      const [first] = doc.sections[0]?.blocks ?? [];
      const firstText = first?.kind === 'paragraph' ? first.text : first?.items[0];
      expect(screen.getByText(firstText ?? '', { exact: false })).toBeTruthy();
      // Adresse en clair, sans « https:// », pour la noter hors ligne (décision du 093).
      const address = pageUrl(id).replace(siteBaseUrl, siteBaseUrl.slice(8));
      expect(screen.getByText(address)).toBeTruthy();
      expect(screen.queryByText(pageUrl(id))).toBeNull();
      // F1 (revue) : hors de l'élément lien, pour que TalkBack la lise seule.
      expect(within(screen.getByRole('link')).queryByText(address)).toBeNull();
    },
  );

  it('les listes sont rendues avec une puce par élément', async () => {
    await open('/legal/notice');
    expect(await screen.findByText(l.bullet(`Courriel : ${publisher.email}`))).toBeTruthy();
  });

  it('Q2 (a) : Mentions légales nomme aussi l’hébergeur de la version en ligne', async () => {
    await open('/legal/notice');
    expect(await screen.findByText(/hébergée par OVH SAS/)).toBeTruthy();
  });

  it.each(['family', 'constructor', 'licences', 'privacy '])(
    'paramètre « %s » : élément introuvable, aucun texte ni lien',
    async (param) => {
      await open(`/legal/${encodeURIComponent(param)}`);
      expect(await screen.findByText(labels.errors.NOT_FOUND)).toBeTruthy();
      expect(screen.queryByRole('link')).toBeNull();
    },
  );
});

describe('ABS-01 lien « Lire la version en ligne »', () => {
  it.each(PAGES)('%s : un appui appelle openURL une fois, avec pageUrl', async (id) => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await open(`/legal/${id}`);
    const link = await screen.findByRole('link', { name: l.linkAccessibility });
    await fireEvent.press(link);
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith(pageUrl(id));
    expect(screen.queryByText(l.openFailed)).toBeNull();
  });

  it('échec : message sous le lien, journal sans adresse, effacé à l’appui suivant', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('NO_BROWSER'));
    const router = await open('/legal/terms');
    const link = await screen.findByRole('link', { name: l.linkAccessibility });
    await fireEvent.press(link);
    const message = await screen.findByText(l.openFailed);
    // F2 (revue) : annoncé par TalkBack.
    expect(message.props.accessibilityRole).toBe('alert');
    expect(message.props.accessibilityLiveRegion).toBe('polite');
    expect(router.getPathname()).toBe('/legal/terms');
    expect(log).toHaveBeenCalledWith('LINK_OPEN_FAILED', { pageId: 1 });
    expect(JSON.stringify(jest.mocked(log).mock.calls)).not.toMatch(/https?:|jitavision|\//);
    openURL.mockResolvedValueOnce(undefined);
    await fireEvent.press(link);
    await waitFor(() => expect(screen.queryByText(l.openFailed)).toBeNull());
    expect(openURL).toHaveBeenCalledTimes(2);
  });

  it('F6 : message effacé avant la réponse ; appui ignoré tant que le précédent attend', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('NO_BROWSER'));
    await open('/legal/privacy');
    const link = await screen.findByRole('link', { name: l.linkAccessibility });
    await fireEvent.press(link);
    expect(await screen.findByText(l.openFailed)).toBeTruthy();
    let answer: (value: undefined) => void = () => {};
    openURL.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    // Appui en attente : fireEvent attendrait la réponse, il n'est donc pas attendu ici.
    const pending = fireEvent.press(link);
    await waitFor(() => expect(screen.queryByText(l.openFailed)).toBeNull());
    expect(openURL).toHaveBeenCalledTimes(2);
    fireEvent.press(link);
    expect(openURL).toHaveBeenCalledTimes(2);
    answer(undefined);
    await pending;
    expect(screen.queryByText(l.openFailed)).toBeNull();
    openURL.mockResolvedValueOnce(undefined);
    await fireEvent.press(link);
    expect(openURL).toHaveBeenCalledTimes(3);
  });
});
