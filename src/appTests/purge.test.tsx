// Page Conservation et purge des anciennes saisons (tickets 015b et 084, EX-24, SEC-11, ABS-05),
// sur une vraie base node:sqlite et le jeu fictif. Horloge figée au vendredi 27/11/2026. Ligne
// Conservation de Paramètres, qui ouvre la page (ticket 084).
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { addSeason, counts, oldSeason } from '@/__fixtures__/purgeSeed';
import { type Seeded, seed } from '@/__fixtures__/seed';
import Retention from '@/app/conservation';
import Backup from '@/app/donnees';
import { RootStack, tabRoutes } from '@/appTests/tabRoutes';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { settingsRepo } from '@/data/settingsRepo';
import { type FileTask, fileLock } from '@/hooks/fileLock';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));
jest.mock('@/data/expoFiles', () => ({ expoBackupDeps: { files: { clear: async () => {} } } }));
const { log } = jest.requireMock('@/data/log') as { log: jest.Mock };

const routes = { _layout: RootStack, ...tabRoutes, conservation: Retention, donnees: Backup };
const open = (initialUrl = '/conservation') => renderRouter(routes, { initialUrl });
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('EX-24 page Conservation : conservation et purge', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    mockDb = db;
    log.mockClear();
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    for (const task of ['export', 'restore', 'cleanup', 'erase'] as FileTask[]) {
      fileLock.release(task);
    }
    mockDb = null;
    await db.close();
  });

  it('EX-24 « Garder les 3 dernières saisons » par défaut, aucune saison au-delà', async () => {
    await open();
    expect(await screen.findByRole('header', { name: 'Conservation' })).toBeTruthy();
    expect(await screen.findByText('Aucune saison ne dépasse cette durée.')).toBeTruthy();
    // Ticket 020 : les morceaux de la phrase sont cachés au lecteur d'écran, le bouton la lit en
    // entier (pas de double lecture).
    const hidden = { includeHiddenElements: true };
    expect(screen.getByText('Garder les', hidden)).toBeTruthy();
    expect(screen.getByText('dernières saisons', hidden)).toBeTruthy();
    expect(screen.queryByText('Garder les')).toBeNull();
    expect(screen.queryByText('dernières saisons')).toBeNull();
    expect(button('Garder les 3 dernières saisons')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Purger/ })).toBeNull();
  });

  it('EX-24 choisir 1 saison : enregistré, candidates listées, rien de purgé', async () => {
    await addSeason(db, '2024-2025', '2024-09-01', '2025-07-31');
    const before = await counts(db);
    await open();
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Garder les 3 dernières saisons' }),
    );
    expect(button('1 saison')).toBeTruthy();
    expect(button('2 saisons')).toBeTruthy();
    await fireEvent.press(button('1 saison'));
    expect(
      await screen.findByText('2 saisons dépassent cette durée : Saison 2025-2026, 2024-2025.'),
    ).toBeTruthy();
    expect(button('Purger 2 saisons…')).toBeTruthy();
    expect(await settingsRepo(db).retentionSeasons()).toBe(1);
    // Ticket 020 : pour 1, « Garder la [1 ▾] dernière saison », lu sans le chiffre.
    expect(screen.getByText('Garder la', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('dernière saison', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('dernière saison')).toBeNull();
    expect(button('Garder la dernière saison')).toBeTruthy();
    expect({ ...(await counts(db)), settings: 0 }).toEqual({ ...before, settings: 0 });
  });

  it('EX-24 confirmation chiffrée au caractère près, puis purge réelle, et la page reste Conservation', async () => {
    const old = await oldSeason(db, s);
    await settingsRepo(db).setRetentionSeasons(2);
    const router = await open();
    expect(await screen.findByText('1 saison dépasse cette durée : 2023-2024.')).toBeTruthy();
    await fireEvent.press(button('Purger 2023-2024…'));
    expect(await screen.findByRole('header', { name: 'Purger 2023-2024 ?' })).toBeTruthy();
    expect(
      screen.getByText(
        'Seront effacés définitivement : la saison 2023-2024, son groupe, son créneau, sa séance et ses 3 présences.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('définitivement')).toHaveStyle({ fontFamily: 'IBMPlexSans-Bold' });
    expect(
      screen.getByText(
        '2 membres qui ne figurent plus dans aucune saison conservée seront aussi effacés.',
      ),
    ).toBeTruthy();
    await fireEvent.press(button('Purger'));
    await waitFor(() =>
      expect(screen.getByText('Aucune saison ne dépasse cette durée.')).toBeTruthy(),
    );
    expect(screen.queryByRole('header', { name: 'Purger 2023-2024 ?' })).toBeNull();
    // Ticket 084 (maquette « purge ») : après la purge, retour à Conservation.
    expect(router.getPathname()).toBe('/conservation');
    expect(await db.query('SELECT id FROM seasons WHERE id = ?', [old.seasonId])).toEqual([]);
    expect(await db.query('SELECT id FROM members WHERE id = ?', [old.onlyOld])).toEqual([]);
  });

  it('EX-24 « Garder » ferme la confirmation sans rien effacer', async () => {
    await oldSeason(db, s);
    await settingsRepo(db).setRetentionSeasons(2);
    const before = await counts(db);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Purger 2023-2024…' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Garder' }));
    await waitFor(() =>
      expect(screen.queryByRole('header', { name: 'Purger 2023-2024 ?' })).toBeNull(),
    );
    expect(await counts(db)).toEqual(before);
  });

  it('EX-24 appel en cours dans une saison purgée : annoncé', async () => {
    await settingsRepo(db).setRetentionSeasons(1);
    // L'appel en cours du jeu fictif passe dans la saison 2025-2026, qui sera purgée.
    await db.execute('UPDATE roll_call_drafts SET season_id = ?', [s.otherSeasonId]);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Purger Saison 2025-2026…' }));
    expect(await screen.findByText(/L’appel en cours sera aussi effacé\.$/)).toBeTruthy();
  });

  it('EX-24 échec : « La purge n’a pas abouti. Rien n’a été effacé. », rien d’effacé', async () => {
    await oldSeason(db, s);
    await settingsRepo(db).setRetentionSeasons(2);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Purger 2023-2024…' }));
    await screen.findByRole('header', { name: 'Purger 2023-2024 ?' });
    // Entre la confirmation et la purge, une saison plus récente disparaît : 2023-2024 est gardée.
    await db.execute('DELETE FROM seasons WHERE id = ?', [s.otherSeasonId]);
    const before = await counts(db);
    await fireEvent.press(button('Purger'));
    expect(await screen.findByText('La purge n’a pas abouti. Rien n’a été effacé.')).toBeTruthy();
    expect(log).toHaveBeenCalledWith('PURGE_FAILED');
    expect(await counts(db)).toEqual(before);
  });

  // Ticket 084 : la page à part garde le verrou commun (export, restauration, nettoyage, purge
  // ou effacement en cours).
  it.each(['export', 'restore', 'cleanup', 'erase'] as FileTask[])(
    'SEC-11 purge et choix de la durée désactivés sous le verrou (%s)',
    async (task) => {
      await oldSeason(db, s);
      await settingsRepo(db).setRetentionSeasons(2);
      await open();
      const purgeButton = await screen.findByRole('button', { name: 'Purger 2023-2024…' });
      expect(purgeButton).not.toBeDisabled();
      expect(button('Garder les 2 dernières saisons')).not.toBeDisabled();
      await act(async () => {
        fileLock.acquire(task);
      });
      await waitFor(() => expect(button('Purger 2023-2024…')).toBeDisabled());
      expect(button('Garder les 2 dernières saisons')).toBeDisabled();
      await act(async () => {
        fileLock.release(task);
      });
      await waitFor(() => expect(button('Purger 2023-2024…')).not.toBeDisabled());
    },
  );

  // Décision du porteur du 2026-12-03 (ticket 084) : sous le verrou, seul « Purger » est grisé ;
  // « Garder » et le retour restent actifs.
  it('SEC-11 confirmation ouverte sous le verrou : « Purger » grisé, « Garder » ferme sans rien effacer', async () => {
    await oldSeason(db, s);
    await settingsRepo(db).setRetentionSeasons(2);
    const before = await counts(db);
    await open();
    await fireEvent.press(await screen.findByRole('button', { name: 'Purger 2023-2024…' }));
    await screen.findByRole('header', { name: 'Purger 2023-2024 ?' });
    expect(button('Purger')).not.toBeDisabled();
    await act(async () => {
      fileLock.acquire('export');
    });
    await waitFor(() => expect(button('Purger')).toBeDisabled());
    expect(button('Garder')).not.toBeDisabled();
    expect(screen.getAllByRole('button', { name: labels.common.back }).length).toBeGreaterThan(1);
    await fireEvent.press(button('Garder'));
    await waitFor(() =>
      expect(screen.queryByRole('header', { name: 'Purger 2023-2024 ?' })).toBeNull(),
    );
    expect(await counts(db)).toEqual(before);
  });

  it('SEC-11 pendant une purge, export et restauration de Sauvegarde désactivés', async () => {
    await open('/donnees');
    expect(
      await screen.findByRole('button', { name: 'Exporter une sauvegarde' }),
    ).not.toBeDisabled();
    await act(async () => {
      fileLock.acquire('erase');
    });
    await waitFor(() => expect(button('Exporter une sauvegarde')).toBeDisabled());
    expect(button('Choisir un fichier…')).toBeDisabled();
  });
});

describe('Paramètres : ligne Conservation (EX-24)', () => {
  let db: Db;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    await seed(db);
    mockDb = db;
    jest.useFakeTimers({ advanceTimers: true, now: new Date(2026, 10, 27, 18, 0) });
  });
  afterEach(async () => {
    jest.useRealTimers();
    mockDb = null;
    await db.close();
  });

  // Expressions écrites en dur : pas de RegExp construite (alerte Semgrep, ticket 019).
  it.each([
    [null, '3 saisons', /^Conservation, 3 saisons/],
    [1, '1 saison', /^Conservation, 1 saison/],
  ])('conservation %p : « %s », et la ligne ouvre Conservation', async (retention, shown, row) => {
    expect(row.source).toContain(shown);
    if (retention !== null) await settingsRepo(db).setRetentionSeasons(retention);
    const router = await open('/parametres');
    expect(await screen.findByText(shown)).toBeTruthy();
    await fireEvent.press(button(row));
    await waitFor(() => expect(router.getPathname()).toBe('/conservation'));
    expect(await screen.findByRole('header', { name: 'Conservation' })).toBeTruthy();
    // Retour de la page : Paramètres (maquette « conservation »).
    await fireEvent.press(button(labels.common.back));
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
  });

  it('Conservation ouverte seule : le retour mène à Paramètres', async () => {
    const router = await open('/conservation');
    await fireEvent.press(await screen.findByRole('button', { name: labels.common.back }));
    await waitFor(() => expect(router.getPathname()).toBe('/parametres'));
  });
});
