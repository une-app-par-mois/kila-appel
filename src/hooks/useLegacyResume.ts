// « Reprendre les anciennes données » côté écran (ticket 111n, EX-44, EX-22, EX-20 ; zone sensible ;
// plan validé par le porteur le 2026-12-05). La séquence est celle du 111m (`resumeLegacy`),
// inchangée : ce hook montre ses états et rend la décision de l'encadrant, comme useRestore.
// Aussi la présence de la ligne des Paramètres (`useResumeAvailable`). ABS-04 : le journal ne
// reçoit que des codes.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { expoResumeSource } from '@/data/legacy/expoLegacyRestore';
import { log } from '@/data/log';
import { type LegacyResumeDeps, type LegacyResumeState, resumeLegacy } from '@/hooks/legacyResume';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';
import { offerResumeNotice } from '@/hooks/useUpgradeNotice';

/** Après une réussite : `notice` vrai si le message du 111d est à ouvrir. */
export type LegacyResumeNav = { onDone(notice: boolean): void };

const FAILED: LegacyResumeState = { step: 'failed' };

/**
 * EX-44 : la séquence est lancée une seule fois, base prête. La décision est une promesse :
 * « non » par Annuler, par le retour ou par la fermeture de l'écran. Tout refus ou échec, même
 * un rejet jamais attendu, donne la carte d'échec. Après une réussite : le message du 111d est
 * proposé avec les corrections, sauf si l'ancienne base était vide (aucun membre, groupe ni séance).
 */
export const useLegacyResume = (deps: LegacyResumeDeps, nav: LegacyResumeNav) => {
  const db = useDatabase();
  const [state, setState] = useState<LegacyResumeState>({ step: 'verifying' });
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const navRef = useRef(nav);
  navRef.current = nav;
  const mounted = useRef(false);
  const started = useRef(false);
  const answer = useRef<((yes: boolean) => void) | null>(null);

  const reply = useCallback((yes: boolean) => {
    const resolve = answer.current;
    answer.current = null;
    resolve?.(yes);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      reply(false);
    };
  }, [reply]);

  useEffect(() => {
    if (db === null || started.current) return;
    started.current = true;
    const show = (next: LegacyResumeState) => {
      if (mounted.current) setState(next);
    };
    const decide = () =>
      mounted.current
        ? new Promise<boolean>((resolve) => {
            answer.current = resolve;
          })
        : Promise.resolve(false);
    void resumeLegacy(depsRef.current, db, { show, decide })
      .then((outcome) => {
        // Refus de la confirmation : l'écran est déjà quitté (Annuler, retour).
        if (outcome.kind === 'show') show(outcome.state);
      })
      .catch(() => {
        log('LEGACY_RESUME_SCREEN_THREW');
        show(FAILED);
      });
  }, [db]);

  // Effet passif : il passe après celui qui lève le blocage du retour (usePreventRemove).
  useEffect(() => {
    if (state.step !== 'done') return;
    const { members, groups, recordedSessions, legacy } = state.summary;
    const empty = members + groups + recordedSessions === 0;
    if (!empty && legacy !== undefined) offerResumeNotice(legacy.corrections);
    navRef.current.onDone(!empty && legacy !== undefined);
  }, [state]);

  return {
    state,
    confirm: useCallback(() => reply(true), [reply]),
    cancel: useCallback(() => reply(false), [reply]),
  };
};

/**
 * Ligne « Reprendre les anciennes données » des Paramètres : vrai si une ancienne base est à
 * reprendre. Relue à chaque retour sur l'onglet et après chaque modification (Tout effacer, reprise
 * réussie) ; faux pendant la lecture et si elle échoue (aucun message).
 */
export const useResumeAvailable = (): boolean => {
  const [focus, setFocus] = useState(0);
  useFocusEffect(useCallback(() => setFocus((n) => n + 1), []));
  const load = useMemo(
    () => (focus === 0 ? null : async () => (await expoResumeSource().catch(() => null)) !== null),
    [focus],
  );
  const { value } = useLoaded(load, 'LEGACY_RESUME_SOURCE_FAILED', {}, true);
  return value === true;
};
