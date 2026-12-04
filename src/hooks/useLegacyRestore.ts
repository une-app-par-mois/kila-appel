// « Restaurer une sauvegarde » depuis « Reprise impossible » (ticket 111j ; EX-22, EX-20, EX-45 ;
// zone sensible), côté écran. La séquence est l'action du 111c (`restoreOverLegacy`), inchangée :
// ce hook montre ses états et rend la décision de l'encadrant. Utilisé par le layout racine, qui
// ne se démonte pas, comme useRecovery. ABS-04 : le journal ne reçoit que des codes.
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import type { RestoreDeps } from '@/data/expoFiles';
import { log } from '@/data/log';
import type { LegacyRestoreState } from '@/hooks/upgradeChoices';
import { type DatabaseState, restoreOverLegacy } from '@/hooks/useDatabase';

/** `idle` : aucune restauration en cours, l'écran montre ses trois choix. */
export type LegacyRestoreView = { step: 'idle' } | LegacyRestoreState;

const IDLE: LegacyRestoreView = { step: 'idle' };
const isRefusal = (state: LegacyRestoreView) =>
  state.step === 'rejected' || state.step === 'failed';

/** Retour Android : sans écouteur, bloqué (recopie), ou Annuler (confirmation). */
type BackMode = 'free' | 'block' | 'cancel';

/**
 * État de la restauration depuis « Reprise impossible ». Sélecteur fermé, Annuler ou action
 * ignorée : retour aux trois choix, sans message ; refus ou échec : sa carte, effacée par
 * `dismiss` (autre choix) ou quand le statut de la base change ; réussite : rien, la base publiée
 * mène à l'accueil. Le retour Android vaut Annuler à la confirmation et reste sans effet pendant
 * la recopie. Un deuxième appui pendant une restauration est sans effet.
 */
export const useLegacyRestore = (deps: RestoreDeps, status: DatabaseState['status']) => {
  const [state, setState] = useState<LegacyRestoreView>(IDLE);
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const mounted = useRef(true);
  const running = useRef(false);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const back = useRef<{ mode: BackMode; remove(): void }>({ mode: 'free', remove: () => {} });

  const reply = useCallback((yes: boolean) => {
    const resolve = answer.current;
    answer.current = null;
    resolve?.(yes);
  }, []);

  /** Change l'écouteur du retour Android tout de suite (pas au rendu suivant). */
  const setBack = useCallback(
    (mode: BackMode) => {
      if (back.current.mode === mode) return;
      back.current.remove();
      if (mode === 'free') {
        back.current = { mode, remove: () => {} };
        return;
      }
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (mode === 'cancel') reply(false);
        return true;
      });
      back.current = { mode, remove: () => subscription.remove() };
    },
    [reply],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      reply(false);
      setBack('free');
    };
  }, [reply, setBack]);

  const dismiss = useCallback(() => {
    setState((current) => (isRefusal(current) ? IDLE : current));
  }, []);

  // Comme useRecovery : un refus affiché ne survit pas à un changement de la base.
  // biome-ignore lint/correctness/useExhaustiveDependencies: relancé à chaque changement de statut.
  useEffect(dismiss, [status, dismiss]);

  const choose = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    const show = (next: LegacyRestoreView) => {
      setBack(next.step === 'confirm' ? 'cancel' : next.step === 'restoring' ? 'block' : 'free');
      if (mounted.current) setState(next);
    };
    try {
      // Dès l'appui : « Réessayer » et « Commencer sans » désactivés jusqu'à l'issue.
      show({ step: 'picking' });
      const outcome = await restoreOverLegacy(depsRef.current, {
        show,
        decide: () =>
          mounted.current
            ? new Promise<boolean>((resolve) => {
                answer.current = resolve;
              })
            : Promise.resolve(false),
      });
      // Refus et échec restent affichés ; tout le reste revient aux trois choix (réussite : la
      // base publiée a déjà remplacé cet écran par l'accueil).
      show(outcome.kind === 'show' && isRefusal(outcome.state) ? outcome.state : IDLE);
    } catch {
      // Jamais attendu (l'action rattrape ses erreurs) : rien n'a été modifié, choix de nouveau.
      log('LEGACY_RESTORE_SCREEN_THREW');
      show({ step: 'failed' });
    } finally {
      running.current = false;
    }
  }, [setBack]);

  return {
    state,
    choose,
    dismiss,
    confirm: useCallback(() => reply(true), [reply]),
    cancel: useCallback(() => reply(false), [reply]),
  };
};

export type LegacyRestoreControls = ReturnType<typeof useLegacyRestore>;
