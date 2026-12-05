import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { theme } from '@/config/theme';
import { expoRestoreDeps } from '@/data/expoFiles';
import { log } from '@/data/log';
import {
  acceptEmptyDatabase,
  resetDatabase,
  retryDatabase,
  retryUpgrade,
  startWithoutLegacy,
  useDatabaseState,
} from '@/hooks/useDatabase';
import { useLegacyRestore } from '@/hooks/useLegacyRestore';
import { useRecovery } from '@/hooks/useRecovery';
import { useReminders } from '@/hooks/useReminders';
import { useReminderTap } from '@/hooks/useReminderTap';
import { readyDb, useSafetyCopyRetry, useStartupCleanup } from '@/hooks/useStartupCleanup';
import { offerUpgradeNotice } from '@/hooks/useUpgradeNotice';
import { LegacyUpgradeFailed, LegacyUpgradeRunning } from '@/ui/LegacyUpgrade';
import { Recovery } from '@/ui/Recovery';

// Navigation racine (Expo Router). Les onglets sont dans `(tabs)/_layout.tsx`, le reste s'ouvre
// par-dessus, dans cette pile.
// EX-22 (ticket 014c) : ce layout lance l'ouverture de la base. Tant qu'elle n'est pas prête,
// une vue neutre vide ; en cas d'échec, l'écran de récupération. La pile n'est montée qu'une fois
// la base prête et les dossiers temporaires vidés (nettoyage fini, réussi ou non) : aucun écran
// Export ou Restauration ne s'ouvre pendant ce nettoyage. La restauration depuis l'écran de
// récupération (ticket 014f) vit ici : son état survit au passage d'une variante à l'autre, et la
// pile s'affiche d'elle-même (accueil) une fois la base restaurée.
// Racine des gestes : la poignée ≡ des contacts d'urgence (008b). Appui sur une relance (028c) :
// l'appel s'ouvre une fois la pile montée, jamais depuis l'écran de récupération.
// Clavier (087) : `KeyboardProvider` suit le clavier pour tous les écrans, `Modal` comprises.
// Reprise de l'ancienne version (111h, EX-22, EX-44) : « Reprise en cours » (seulement si une
// ancienne base existe, sinon la vue neutre) et « Reprise impossible », à la place de la pile. Sa
// restauration (111j) vit ici aussi, comme celle de l'écran de récupération. Après une reprise
// `done` ou `resumed`, « Vos données ont été reprises » (111d) s'ouvre une fois la pile montée.
export default function RootLayout() {
  const database = useDatabaseState();
  const cleaned = useStartupCleanup();
  // Copie de secours de l'ancienne version (111k) : nouvel essai de son effacement, base prête.
  useSafetyCopyRetry(readyDb(database));
  const recovery = useRecovery(expoRestoreDeps, database.status);
  const legacyRestore = useLegacyRestore(expoRestoreDeps, database.status);
  // Relances (028b) : reprogrammées seulement une fois la base prête.
  useReminders();
  const showRecovery =
    database.status === 'failed' ||
    database.status === 'restoreFailed' ||
    database.status === 'erased';
  const ready = database.status === 'ready' && cleaned;
  useReminderTap(showRecovery ? 'recovery' : ready ? 'ready' : 'starting');
  const upgrade = database.status === 'ready' ? database.upgrade : undefined;
  useEffect(() => {
    if (!ready || !offerUpgradeNotice(upgrade)) return;
    try {
      router.push('/reprise');
    } catch {
      // ABS-04 : un code seul ; l'accueil reste affiché, sans le message.
      log('UPGRADE_NOTICE_PUSH_FAILED');
    }
  }, [ready, upgrade]);
  const content = () => {
    if (database.status === 'upgrading') return <LegacyUpgradeRunning />;
    if (database.status === 'upgradeFailed') {
      return (
        <LegacyUpgradeFailed
          cause={database.cause}
          pending={database.pending}
          restore={legacyRestore}
          cleaned={cleaned}
          onRetry={retryUpgrade}
          onStartWithout={() => void startWithoutLegacy()}
        />
      );
    }
    if (showRecovery) {
      return (
        <Recovery
          database={database}
          restore={recovery}
          cleaned={cleaned}
          onRetry={retryDatabase}
          onStartOver={() => void resetDatabase()}
          onAcceptEmpty={acceptEmptyDatabase}
        />
      );
    }
    if (ready) {
      return <Stack screenOptions={{ headerShown: false }} />;
    }
    return <View testID="startup" style={styles.neutral} />;
  };
  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider>{content()}</KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  neutral: { flex: 1, backgroundColor: theme.colors.papier },
});
