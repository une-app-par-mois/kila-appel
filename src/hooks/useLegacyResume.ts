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

// Séquence en cours, toutes instances de l'écran confondues (revue de sécurité du 2026-12-05) :
// un écran quitté pendant la vérification garde le verrou du 111m jusqu'à sa fin ; un écran rouvert
// l'attend, sur « Vérification… », au lieu d'essuyer un refus. Ne rejette jamais.
let running: Promise<void> | null = null;

/** Tests seulement : un nouveau lancement de l'appli. */
export const resetLegacyResumeForTests = (): void => {
  running = null;
};

/** Fin de la séquence : refus, échec ou réussite. */
const isEnd = (state: LegacyResumeState) =>
  state.step === 'failed' || state.step === 'rejected' || state.step === 'done';

/**
 * EX-44 : la séquence est lancée une seule fois, base prête. La décision est une promesse :
 * « non » par Annuler, par le retour ou par la fermeture de l'écran. Tout refus ou échec, même
 * un rejet jamais attendu, donne la carte d'échec. Après une réussite : le message du 111d est
 * toujours proposé avec les corrections, même pour une ancienne base vide (comptes à 0 ; décision
 * du porteur du 2026-12-05). Une séquence encore en cours (écran quitté puis rouvert) est
 * attendue avant d'en lancer une. Dès `confirm()`, `confirmed` est posé : `cancel` ne fait plus
 * rien et l'écran bloque le retour, jusqu'à la fin de la séquence.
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
  const confirmedRef = useRef(false);
  const [confirmed, setConfirmed] = useState(false);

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
      if (!mounted.current) return;
      // Fin : le blocage est levé, pour « Annuler » de la carte d'échec ou l'accueil après une
      // réussite (l'écran garde ses boutons désactivés sur `done`).
      if (isEnd(next)) {
        confirmedRef.current = false;
        setConfirmed(false);
      }
      setState(next);
    };
    const decide = () =>
      mounted.current
        ? new Promise<boolean>((resolve) => {
            answer.current = resolve;
          })
        : Promise.resolve(false);
    const previous = running;
    const sequence = (async () => {
      await previous;
      // Écran déjà quitté pendant l'attente : rien à lancer.
      if (!mounted.current) return;
      try {
        const outcome = await resumeLegacy(depsRef.current, db, { show, decide });
        // Refus de la confirmation : l'écran est déjà quitté (Annuler, retour).
        if (outcome.kind === 'show') show(outcome.state);
      } catch {
        log('LEGACY_RESUME_SCREEN_THREW');
        show(FAILED);
      }
    })();
    running = sequence;
    void sequence.then(() => {
      if (running === sequence) running = null;
    });
  }, [db]);

  // Effet passif : il passe après celui qui lève le blocage du retour (usePreventRemove).
  useEffect(() => {
    if (state.step !== 'done') return;
    const { legacy } = state.summary;
    if (legacy !== undefined) offerResumeNotice(legacy.corrections);
    navRef.current.onDone(legacy !== undefined);
  }, [state]);

  return {
    state,
    confirmed,
    confirm: useCallback(() => {
      confirmedRef.current = true;
      setConfirmed(true);
      reply(true);
    }, [reply]),
    /** « non » ; faux, et rien n'est fait, une fois la confirmation donnée. */
    cancel: useCallback(() => {
      if (confirmedRef.current) return false;
      reply(false);
      return true;
    }, [reply]),
  };
};

/**
 * Ligne « Reprendre les anciennes données » des Paramètres : vrai si une ancienne base est à
 * reprendre. Relue à chaque retour sur l'onglet et après chaque modification (Tout effacer, reprise
 * réussie) ; faux pendant la lecture. Une lecture qui échoue (jamais attendu : `expoResumeSource`
 * rend null) écrit son code au journal et cache la ligne, sans message à l'écran.
 */
export const useResumeAvailable = (): boolean => {
  const [focus, setFocus] = useState(0);
  useFocusEffect(useCallback(() => setFocus((n) => n + 1), []));
  const load = useMemo(
    () => (focus === 0 ? null : async () => (await expoResumeSource()) !== null),
    [focus],
  );
  const { value, loadFailed } = useLoaded(load, 'LEGACY_RESUME_SOURCE_FAILED', {}, true);
  return value === true && !loadFailed;
};
