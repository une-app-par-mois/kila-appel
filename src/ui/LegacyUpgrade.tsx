// Écrans de la reprise des données de l'ancienne version au démarrage (ticket 111h, EX-22, EX-44 ;
// maquettes « Reprise : en cours » et « Reprise : impossible » du 105b) : affichés par le layout
// racine à la place de la pile, rien d'autre n'est ouvert. Aucun code ni nom de fichier (ABS-04).
// - en cours : texte seul, aucun bouton ; le retour Android est sans effet ;
// - impossible : un même message pour toute cause, sauf la place manquante (sa carte remplace la
//   première) ; « Réessayer » (masqué pour `too_large`, décision du porteur du 2026-12-04), puis
//   « Commencer sans les anciennes données », sans confirmation ; « Restaurer une sauvegarde »
//   vient au 111c. Retour Android sans effet pendant « Commencer sans ».
import { useEffect } from 'react';
import { BackHandler, StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { UpgradeCause } from '@/data/legacy/presenceUpgradeFiles';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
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
  /** « Commencer sans les anciennes données » en cours : boutons désactivés. */
  pending: boolean;
  onRetry: () => void;
  onStartWithout: () => void;
};

export const LegacyUpgradeFailed = ({ cause, pending, onRetry, onStartWithout }: FailedProps) => {
  useBlockBack(pending);
  const tooLarge = cause === 'too_large';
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
      {!tooLarge && <Button label={t.retry} onPress={onRetry} disabled={pending} />}
      <Button
        label={t.startWithout}
        variant="secondary"
        onPress={onStartWithout}
        disabled={pending}
      />
      <Text style={styles.sub}>{t.help}</Text>
    </Screen>
  );
};

const styles = StyleSheet.create({
  text: { fontFamily: theme.fonts.text, fontSize: 15, color: theme.colors.texte },
  next: { marginTop: theme.spacing * 2 },
  sub: {
    fontFamily: theme.fonts.text,
    fontSize: 15,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
