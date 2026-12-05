// « Reprendre ? » (maquette `reprendre-anciennes`, ticket 111n, EX-44, EX-22, EX-20 ; zone
// sensible ; plan validé par le porteur le 2026-12-05). Ouvert par la ligne « Reprendre les
// anciennes données » des Paramètres. La copie de l'ancienne base est vérifiée sur cet écran,
// résumée, puis remplace toutes les données après confirmation (séquence du 111m). Tout refus ou
// échec : une seule carte, avec « Annuler ». Pendant la recopie, l'écran ne peut pas être quitté.
// Après une réussite : l'accueil, puis « Vos données ont été reprises » (111d) par-dessus.
import { usePreventRemove, useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { expoRestoreDeps } from '@/data/expoFiles';
import { useLegacyResume } from '@/hooks/useLegacyResume';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { RestoreActions, RestoreSummary } from '@/ui/RestoreSummary';
import { Screen } from '@/ui/Screen';

const t = labels.resumeLegacy;

export default function ResumeLegacy() {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/parametres'));
  const { state, confirmed, confirm, cancel } = useLegacyResume(expoRestoreDeps, {
    // Accueil sans retour possible vers la confirmation ; « Continuer » du message y ramène.
    onDone: (notice) => {
      if (router.canDismiss()) router.dismissAll();
      router.replace('/');
      if (notice) router.push('/reprise');
    },
  });
  // Sans effet une fois « Remplacer mes données » appuyé (revue de sécurité du 2026-12-05).
  const leave = () => {
    if (cancel()) back();
  };
  const restoring = state.step === 'restoring';
  // Retour du système et geste sans effet dès la confirmation et pendant la recopie.
  usePreventRemove(restoring || confirmed);
  const busy = restoring || confirmed || state.step === 'done';
  const shown =
    state.step === 'confirm' || state.step === 'restoring' || state.step === 'done' ? state : null;
  const verifying = state.step === 'verifying';
  const failed = state.step === 'failed' || state.step === 'rejected';

  return (
    <Screen title={t.title} onBack={busy ? undefined : leave}>
      {verifying && <Text style={styles.note}>{t.verifying}</Text>}
      {shown !== null && (
        <>
          <RestoreSummary
            summary={shown.summary}
            draft={shown.draft}
            title={t.cardTitle}
            replaceAfter={t.replaceAfter}
            lastSession={false}
            footnote={t.saveFirst}
          />
          <RestoreActions busy={busy} onCancel={leave} onConfirm={confirm} />
        </>
      )}
      {failed && (
        <>
          <Card>
            <Text style={styles.title}>{t.failed}</Text>
            <Text style={styles.note}>{t.nothingChanged}</Text>
          </Card>
          <Button label={labels.restore.cancel} variant="secondary" onPress={leave} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: theme.fonts.textSemi, fontSize: 17, color: theme.colors.texte },
  note: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing,
  },
});
