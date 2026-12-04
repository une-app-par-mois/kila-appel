// Message « Vos données ont été reprises » (ticket 111d, EX-44 ; maquette « Reprise : réussie » du
// 105b), ouvert par le layout racine une seule fois après une reprise `done` ou `resumed`
// (src/hooks/useUpgradeNotice.ts). Comptes d'EX-20 lus d'un bloc par TalkBack ; corrections par
// sorte, sans aucun nom (ABS-04). « Faire une sauvegarde » ouvre Sauvegarde, « Continuer » l'accueil
// ; le retour Android fait comme « Continuer ». Pas de flèche de retour (maquette). Ouvert sans
// message à annoncer (lien profond, déjà vu) : l'accueil.
import { useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { BackHandler, StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { consumeUpgradeNotice, useUpgradeNotice } from '@/hooks/useUpgradeNotice';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Screen } from '@/ui/Screen';

const t = labels.upgradeDone;

export default function UpgradeNotice() {
  const router = useRouter();
  const { due, corrections, counts, settled } = useUpgradeNotice();

  const onContinue = useCallback(() => {
    consumeUpgradeNotice();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
  const onSave = () => {
    consumeUpgradeNotice();
    router.replace('/donnees');
  };

  useEffect(() => {
    if (!due) router.replace('/');
  }, [due, router]);
  useEffect(() => {
    if (!due) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onContinue();
      return true;
    });
    return () => subscription.remove();
  }, [due, onContinue]);

  if (!due || !settled || corrections === null) return <Screen title={t.title} />;
  const corrected = t.corrections(corrections);
  return (
    <Screen title={t.title}>
      <Card>
        <Text style={styles.title}>{t.cardTitle}</Text>
        {counts !== null && (
          <Text
            accessible
            accessibilityLabel={t.countsSpoken(
              counts.members,
              counts.groups,
              counts.recordedSessions,
            )}
            style={styles.counts}
          >
            {labels.restore.counts(counts.members, counts.groups, counts.recordedSessions)}
          </Text>
        )}
        {corrected !== null && <Text style={styles.text}>{corrected}</Text>}
        <Text style={styles.text}>{labels.restore.legacy.notKept}</Text>
      </Card>
      <Card>
        <Text style={styles.title}>{t.remindTitle}</Text>
        <Text style={styles.text}>{t.remind}</Text>
      </Card>
      <Button label={t.save} onPress={onSave} />
      <Button label={t.continue} variant="secondary" onPress={onContinue} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: theme.fonts.textSemi, fontSize: 17, color: theme.colors.texte },
  counts: {
    fontFamily: theme.fonts.digits,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing,
  },
  text: {
    fontFamily: theme.fonts.text,
    fontSize: 15,
    color: theme.colors.texte,
    marginTop: theme.spacing * 2,
  },
});
