// Conservation et purge des anciennes saisons pour la page Conservation (tickets 015b et 084,
// EX-24, SEC-11, ABS-05 ; zone sensible). La conservation est un réglage (1 à 3 saisons, 3 par défaut) : la
// changer ne purge rien. Les candidates sont calculées au jour de l'horloge partagée ; la purge
// prend le verrou commun (aucun export ni aucune restauration pendant, ni l'inverse) et revérifie
// la liste au jour où elle part. Tout effacer (ticket 015f, EX-23, SEC-10) : même verrou, puis
// retrait des relances (ticket 028c), puis vidage des copies du cache. Ticket 111i (EX-23) : les
// fichiers de l'ancienne version sont effacés d'abord ; un échec arrête avant la base. ABS-04 : le
// journal ne reçoit que des codes.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { eraseAll } from '@/data/eraseAll';
import { DataError } from '@/data/errors';
import { cancelAllReminders, dismissAllReminders } from '@/data/expoNotifications';
import { log } from '@/data/log';
import { type PurgeImpact, purge, purgeCandidates, purgeImpact } from '@/data/purge';
import { settingsRepo } from '@/data/settingsRepo';
import { notifyDataChanged, notifyDataErased } from '@/hooks/dataChanged';
import { fileLock } from '@/hooks/fileLock';
import { afterErasingChange } from '@/hooks/safetyCopyTrigger';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';
import { useLocalNow } from '@/hooks/useLocalNow';

export const useErase = () => {
  const db = useDatabase();
  const today = useLocalNow().date;
  // Le jour où la purge part : s'il a changé la liste depuis la confirmation, elle est refusée.
  const todayRef = useRef(today);
  todayRef.current = today;
  const [purging, setPurging] = useState(false);

  const load = useMemo(
    () =>
      db
        ? async () => {
            const retention = await settingsRepo(db).retentionSeasons();
            return { retention, candidates: await purgeCandidates(db, retention, today) };
          }
        : null,
    [db, today],
  );
  // Valeur précédente gardée pendant une relecture (nouveau jour à minuit, donnée modifiée) : la
  // section, et une confirmation ouverte, ne disparaissent pas le temps de relire.
  const { value, loadFailed } = useLoaded(load, 'RETENTION_LOAD_FAILED', {}, true);
  // Durée en vigueur au moment de l'appui sur « Purger », pas forcément celle qui a produit la
  // liste confirmée (relecture en cours, durée changée ailleurs) : la transaction de `purge` exige
  // que les saisons visées soient exactement les candidates pour cette durée, sinon rien n'est
  // effacé (`NOT_PURGEABLE`).
  const retentionRef = useRef<number | null>(null);
  retentionRef.current = value?.retention ?? null;

  /** EX-24 : enregistre la conservation, sans aucune purge ; faux si refusée ou en échec. */
  const setRetention = useCallback(
    async (seasons: number): Promise<boolean> => {
      try {
        if (!db) throw new DataError('DB_NOT_READY');
        await settingsRepo(db).setRetentionSeasons(seasons);
      } catch {
        log('RETENTION_SAVE_FAILED');
        return false;
      }
      notifyDataChanged();
      return true;
    },
    [db],
  );

  /** EX-24 : ce que la purge effacera, pour la confirmation. */
  const impact = useCallback(
    (ids: readonly number[]): Promise<PurgeImpact> => {
      if (!db) return Promise.reject(new DataError('DB_NOT_READY'));
      return purgeImpact(db, ids);
    },
    [db],
  );

  /** EX-24, ABS-05 : purge confirmée ; faux si rien n'a été effacé (verrou pris, refus, échec). */
  const purgeNow = useCallback(
    async (ids: readonly number[]): Promise<boolean> => {
      const retention = retentionRef.current;
      if (!db || retention === null || !fileLock.acquire('erase')) {
        log('PURGE_FAILED');
        return false;
      }
      setPurging(true);
      try {
        await purge(db, ids, retention, todayRef.current);
      } catch {
        log('PURGE_FAILED');
        return false;
      } finally {
        fileLock.release('erase');
        setPurging(false);
      }
      notifyDataChanged();
      // Ticket 111g (ABS-05) : copie de secours de l'ancienne version effacée après la purge,
      // hors du verrou commun (file `exclusive` de la reprise), sans être attendue.
      void afterErasingChange(db);
      return true;
    },
    [db],
  );

  return {
    retention: value?.retention ?? null,
    candidates: value?.candidates ?? null,
    loadFailed,
    purging,
    setRetention,
    impact,
    purgeNow,
  };
};

/** EX-24 : durée de conservation seule, pour la ligne de Paramètres. */
export const useRetention = () => {
  const db = useDatabase();
  const load = useMemo(() => (db ? () => settingsRepo(db).retentionSeasons() : null), [db]);
  const { value, loadFailed } = useLoaded(load, 'RETENTION_LOAD_FAILED');
  return { retention: value, loadFailed };
};

/**
 * Ce dont Tout effacer a besoin hors de la base : vider les copies du cache (SEC-10), retirer les
 * relances (SEC-11, ticket 028c), effacer les fichiers de l'ancienne version et savoir s'il en
 * reste (ticket 111i, EX-23).
 */
export type EraseAllDeps = {
  clearCopies: () => Promise<void>;
  clearReminders: () => Promise<void>;
  /**
   * Fichiers hérités, sous le verrou de la reprise ; ne rejette jamais (`eraseLegacyLocked`) ;
   * `erased` : au moins un fichier a été effacé.
   */
  eraseLegacy: () => Promise<{ outcome: 'done' | 'failed'; erased: boolean }>;
  /** Un fichier hérité existe-t-il (phrase de l'écran seulement) ? Rejette si on ne sait pas. */
  legacyPresent: () => Promise<boolean>;
};

/**
 * Issue de Tout effacer. `failed` : rien n'a été effacé (refus, ou base en échec alors qu'aucun
 * fichier hérité n'a été effacé) ; `legacyFailed` : échec des fichiers hérités, ou base en échec
 * après l'effacement de l'un d'eux (« Réessayez », décision du porteur du 2026-12-04).
 */
export type EraseOutcome = 'done' | 'failed' | 'legacyFailed';

/**
 * SEC-11 (ticket 028c) : annule les relances programmées, puis retire celles qui sont affichées.
 * Rejette si l'annulation a échoué ; un retrait en échec est journalisé par l'adaptateur.
 */
export const clearAllReminders = async (): Promise<void> => {
  const cancelled = await cancelAllReminders();
  await dismissAllReminders();
  if (!cancelled) throw new Error('REMINDER_CANCEL_FAILED');
};

/**
 * EX-23, SEC-11, ABS-05 : Tout effacer, sur la base ouverte (jamais la suppression du fichier,
 * réservée à une base abîmée). Sous le verrou commun : d'abord les fichiers de l'ancienne version
 * (111i), puis la base ; seulement si l'effacement réussit, les relances sont annulées et retirées
 * (028c), puis les copies du cache vidées (SEC-10), sous le même verrou ; un échec de l'un ou de
 * l'autre est journalisé et ne bloque rien. `legacy` : phrase des fichiers hérités, testée au
 * montage ; vraie si le test échoue ; elle ne sert qu'à l'affichage.
 */
export const useEraseAll = (deps: EraseAllDeps) => {
  const db = useDatabase();
  const [erasing, setErasing] = useState(false);
  const [legacy, setLegacy] = useState(false);
  const depsRef = useRef(deps);
  depsRef.current = deps;

  useEffect(() => {
    let live = true;
    const found = (there: boolean) => {
      if (live) setLegacy(there);
    };
    depsRef.current.legacyPresent().then(found, () => found(true));
    return () => {
      live = false;
    };
  }, []);

  /**
   * `done` si tout est effacé ; sinon `failed` ou `legacyFailed` (voir `EraseOutcome`) : refusé
   * (verrou pris, base absente, `ERASE_ALL_REFUSED`) ou en échec (`LEGACY_ERASE_FAILED`,
   * `ERASE_ALL_FAILED`). Le vidage n'a pas de limite de temps : un appel système bloqué garderait
   * l'écran figé (risque faible, `delete()` est synchrone).
   */
  const eraseNow = useCallback(async (): Promise<EraseOutcome> => {
    if (!db || !fileLock.acquire('erase')) {
      log('ERASE_ALL_REFUSED');
      return 'failed';
    }
    setErasing(true);
    try {
      // Ce que l'effacement dit avoir effacé fait foi, pas le relevé de l'ouverture (contradicteur).
      const legacyErase = await depsRef.current.eraseLegacy();
      if (legacyErase.outcome === 'failed') return 'legacyFailed';
      try {
        await eraseAll(db);
      } catch {
        log('ERASE_ALL_FAILED');
        return legacyErase.erased ? 'legacyFailed' : 'failed';
      }
      // Relances d'abord : une appli tuée pendant le vidage ne garde pas de relance des données
      // effacées (revue de sécurité du 028c).
      try {
        await depsRef.current.clearReminders();
      } catch {
        log('ERASE_REMINDERS_FAILED');
      }
      try {
        await depsRef.current.clearCopies();
      } catch {
        log('ERASE_COPIES_FAILED');
      }
    } finally {
      fileLock.release('erase');
      setErasing(false);
    }
    // Valeurs lues avant l'effacement périmées (accueil qui garde sa valeur), puis rechargement.
    notifyDataErased();
    return 'done';
  }, [db]);

  return { erasing, legacy, eraseNow };
};
