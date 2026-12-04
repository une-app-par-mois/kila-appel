// Écrans de la reprise des données de l'ancienne version au démarrage (ticket 111h, EX-22, EX-44 ;
// maquettes « Reprise : en cours » et « Reprise : impossible » du 105b) : affichés par le layout
// racine à la place de la pile, rien d'autre n'est ouvert. Aucun code ni nom de fichier (ABS-04).
// - en cours : texte seul, aucun bouton ; le retour Android est sans effet ;
// - impossible : un même message pour toute cause, sauf la place manquante (sa carte remplace la
//   première) ; « Réessayer » (masqué pour `too_large`, décision du porteur du 2026-12-04),
//   « Restaurer une sauvegarde » (ticket 111j : vérification, refus et confirmation sur cet écran,
//   comme « Base illisible »), puis « Commencer sans les anciennes données », sans confirmation.
//   Retour Android sans effet pendant un choix en cours.
import { useEffect } from 'react';
import { BackHandler, StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { UpgradeCause } from '@/data/legacy/presenceUpgradeFiles';
import { useFileLock } from '@/hooks/fileLock';
import type { Notice } from '@/hooks/restoreFlow';
import type { LegacyRestoreControls, LegacyRestoreView } from '@/hooks/useLegacyRestore';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import {
  RestoreActions,
  RestoreRefusal,
  RestoreSummary,
  RestoreVerifying,
  refusalOf,
} from '@/ui/RestoreSummary';
import { Screen } from '@/ui/Screen';

const t = labels.legacyUpgrade;

/** Retour Android sans effet tant que `on` est vrai. */
const useBlockBack = (on: boolean) => {
  useEffect(() => {
    if (!on) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [on]);
};

export const LegacyUpgradeRunning = () => {
  useBlockBack(true);
  return (
    <Screen title={t.runningTitle}>
      <Card>
        <Text style={styles.text}>{t.running}</Text>
        <Text style={[styles.text, styles.next]}>{t.runningNext}</Text>
      </Card>
      <Text style={styles.sub}>{t.runningStatus}</Text>
    </Screen>
  );
};

type FailedProps = {
  cause: UpgradeCause;
  /** Un choix en cours (« Commencer sans », restauration après sa confirmation). */
  pending: boolean;
  /** Restauration depuis cet écran (ticket 111j). */
  restore: LegacyRestoreControls;
  /** Nettoyage du démarrage fini : la restauration peut commencer. */
  cleaned: boolean;
  onRetry: () => void;
  onStartWithout: () => void;
};

/** Vérification, refus ou échec d'une restauration, au-dessus des boutons. */
const RestoreStatus = ({ state }: { state: LegacyRestoreView }) => {
  if (state.step === 'verifying') return <RestoreVerifying />;
  const refused = state.step === 'idle' ? null : refusalOf(state);
  return refused === null ? null : <RestoreRefusal message={refused} />;
};

type ConfirmProps = {
  notice: Notice & { replaces?: boolean };
  busy: boolean;
  restore: LegacyRestoreControls;
};

/**
 * Confirmation de la restauration (ticket 111j), seule à l'écran : sans données dans Ki&La, le
 * texte de la maquette et « Restaurer » en Encre ; avec (`replaces`), « remplacées » et
 * « Remplacer mes données » en Marge (décision du porteur du 2026-12-04). Aucune ligne d'appel en
 * cours : `kila.db` n'est pas lue.
 */
const RestoreConfirm = ({ notice, busy, restore }: ConfirmProps) => {
  const replaces = notice.replaces === true;
  return (
    <Screen title={t.failedTitle}>
      <RestoreSummary
        summary={notice.summary}
        draft={null}
        into={replaces ? undefined : t.restoreInto}
        erase={t.legacyKept}
      />
      <RestoreActions
        busy={busy}
        onCancel={restore.cancel}
        onConfirm={restore.confirm}
        confirm={replaces ? undefined : { label: t.restoreConfirm, variant: 'primary' }}
      />
    </Screen>
  );
};

export const LegacyUpgradeFailed = (props: FailedProps) => {
  const { cause, pending, restore, cleaned } = props;
  const { state } = restore;
  const lock = useFileLock();
  useBlockBack(pending);
  if (state.step === 'confirm' || state.step === 'restoring') {
    const busy = state.step !== 'confirm' || pending;
    return <RestoreConfirm notice={state} busy={busy} restore={restore} />;
  }
  const tooLarge = cause === 'too_large';
  // Tout est désactivé tant qu'un choix est en cours ou qu'une opération tient le verrou des
  // fichiers ; pendant le sélecteur et la vérification aussi, l'issue de la restauration est
  // attendue (revue du 111c).
  const busy = pending || lock !== null || state.step === 'picking' || state.step === 'verifying';
  const onRetry = () => {
    restore.dismiss();
    props.onRetry();
  };
  const onStartWithout = () => {
    restore.dismiss();
    props.onStartWithout();
  };
  return (
    <Screen title={t.failedTitle}>
      {cause === 'space' ? (
        <Card>
          <Text style={styles.text}>{t.space}</Text>
          <Text style={[styles.sub, styles.next]}>{t.spaceUnchanged}</Text>
        </Card>
      ) : (
        <Card>
          <Text style={styles.text}>{t.failed}</Text>
          <Text style={[styles.text, styles.next]}>
            {tooLarge ? t.tooLargeChoice : t.failedChoice}
          </Text>
        </Card>
      )}
      <RestoreStatus state={state} />
      {!tooLarge && <Button label={t.retry} onPress={onRetry} disabled={busy} />}
      <Button
        label={t.restore}
        variant="secondary"
        onPress={() => void restore.choose()}
        disabled={busy || !cleaned}
      />
      <Button label={t.startWithout} variant="secondary" onPress={onStartWithout} disabled={busy} />
      <Text style={styles.sub}>{t.help}</Text>
    </Screen>
  );
};

const styles = StyleSheet.create({
  text: { fontFamily: theme.fonts.text, fontSize: 15, color: theme.colors.texte },
  next: { marginTop: theme.spacing * 2 },
  sub: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
