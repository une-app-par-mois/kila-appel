// Accueil (maquettes Accueil et Accueil avec un appel interrompu, ticket 012) : date du jour et, à
// sa droite, le bouton « Urgence » qui ouvre la recherche d'un contact d'urgence (EX-06, ticket 080,
// décision du porteur du 2026-12-03), appel en cours ou séance du moment (EX-09, EX-14),
// appels manquants (EX-17), bandeau de sauvegarde en bas (EX-21, ticket 014d), même pendant un
// appel en cours. Alertes d'assiduité (EX-25, ticket 022) entre les appels manquants et le bandeau,
// appel en cours compris ; illisibles : section cachée, avec l'erreur ; décisions du porteur du
// 2026-11-27. « Annuler » une séance depuis la carte ou un appel manquant (EX-38, ticket 056 ;
// décision du porteur du 2026-11-30, Q5). Bienvenue (P1, ticket 012b) remplace l'accueil tant qu'une étape reste et qu'aucun
// appel n'est fait, jamais pendant un appel en cours ; si l'avancement ne se lit pas, l'accueil
// s'affiche avec l'erreur (rien n'y est caché). Ordre (ticket 080, décision du porteur du
// 2026-12-03) : carte de la séance ou « Appel en cours » d'abord, puis la frise des séances (F-12,
// EX-35, ticket 060) sous « Séances » ; frise illisible : masquée, avec l'erreur.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { weekdayOfDate } from '@/domain/occurrences';
import { useAlerts } from '@/hooks/useAlerts';
import { useBackupBanner } from '@/hooks/useBackupReminder';
import { useLocalNow } from '@/hooks/useLocalNow';
import { useDraft, useMissingRollCalls } from '@/hooks/useRollCall';
import { useSetupProgress } from '@/hooks/useSeasons';
import { useStrip } from '@/hooks/useStrip';
import { AttendanceAlerts } from '@/ui/AttendanceAlerts';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { MissingCalls } from '@/ui/MissingCalls';
import { RollCallEntry } from '@/ui/RollCallEntry';
import { Screen } from '@/ui/Screen';
import { SessionStrip } from '@/ui/SessionStrip';
import { isSetupDone, Welcome } from '@/ui/Welcome';

const h = labels.home;

export default function Home() {
  const router = useRouter();
  // L'heure avance d'elle-même (horloge partagée avec la barre d'onglets) : séance du moment et
  // appels manquants suivent, y compris au retour au premier plan.
  const now = useLocalNow();
  const [, month, day] = now.date.split('-').map(Number);
  const { missing, loadFailed } = useMissingRollCalls(now);
  const setup = useSetupProgress(now.date);
  const alerts = useAlerts(now.date);
  const strip = useStrip(now);
  // Bandeau illisible : caché, sans message (revue du 014d).
  const backupDays = useBackupBanner(now.date);
  // Appel en cours : pas de Bienvenue, et pas d'« Annuler » sur la ligne de sa séance (056).
  const { draft, loaded: draftLoaded } = useDraft();
  const [entryError, setEntryError] = useState<string | undefined>();
  const title = h.title(
    labels.weekdays[weekdayOfDate(now.date) - 1] ?? '',
    day ?? 0,
    h.months[(month ?? 1) - 1] ?? '',
  );
  // Déjà là pendant le chargement : l'en-tête ne change pas quand l'accueil arrive.
  const emergency = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={labels.emergency.entry}
      onPress={() => router.push('/urgence')}
      style={({ pressed }) => [styles.emergency, pressed && styles.pressed]}
    >
      <Text numberOfLines={1} style={styles.emergencyText}>
        {h.emergency}
      </Text>
    </Pressable>
  );
  // Rien tant que l'avancement n'est pas connu : ni Bienvenue ni accueil ne clignote.
  if (!setup.loadFailed && (!setup.progress || !draftLoaded))
    return <Screen title={title} headerAction={emergency} />;
  if (setup.progress && !draft && !isSetupDone(setup.progress))
    return (
      <Screen title={labels.welcome.title}>
        <Welcome progress={setup.progress} created={setup.created} anySeason={setup.anySeason} />
      </Screen>
    );
  return (
    <Screen
      title={title}
      headerAction={emergency}
      error={
        loadFailed || setup.loadFailed || alerts.loadFailed || strip.loadFailed
          ? labels.common.loadFailed
          : entryError
      }
    >
      <RollCallEntry now={now} onError={setEntryError} />
      {!strip.loadFailed && <SessionStrip strip={strip.strip} today={now.date} />}
      <MissingCalls missing={missing} draft={draft} />
      {!alerts.loadFailed && (
        <AttendanceAlerts alerts={alerts.alerts} threshold={alerts.threshold} />
      )}
      {backupDays !== null && (
        <Card warning>
          <Text style={styles.bannerTitle}>{h.backupBanner(backupDays)}</Text>
          <Text style={styles.bannerText}>{h.backupBannerText}</Text>
          <Button label={h.backupNow} variant="secondary" onPress={() => router.push('/donnees')} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Maquette (.btn-urgence) : 44 dp de haut, sans icône, cadre et texte Marge ; en haut de la
  // rangée quand la date passe sur plusieurs lignes ; jamais rétréci (NF-06).
  emergency: {
    minHeight: theme.minTouchTarget,
    flexShrink: 0,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing * 3.5,
    backgroundColor: theme.colors.blanc,
    borderWidth: 1.5,
    borderColor: theme.colors.marge,
    borderRadius: theme.radii.bouton,
  },
  emergencyText: { fontFamily: theme.fonts.textSemi, fontSize: 15, color: theme.colors.marge },
  pressed: { opacity: 0.6 },
  bannerTitle: { fontFamily: theme.fonts.textSemi, fontSize: 17, color: theme.colors.texte },
  bannerText: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing,
    marginBottom: theme.spacing * 2.5,
  },
});
