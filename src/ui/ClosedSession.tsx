// « Rétablir la séance » (maquette Séance annulée : rétablir, EX-38, ticket 057) : séance annulée
// ou non planifiée ouverte depuis l'historique (frise au 060). Rétablir passe par le dépôt des états
// (054a, useSessionState) : une séance passée redevient un appel manquant, une préparation revient
// intacte. Sans confirmation : rien de visible n'est effacé (054a F2, ABS-05). Bouton masqué si la
// séance n'est plus due (saison inactive, créneau supprimé, date hors du créneau) ; un refus final
// à l'appui est dit, puis le bouton est retiré. Après une réussite, retour sans message (décision
// du porteur du 2026-12-01). Seul `slotId` irait dans un journal (ABS-04).
import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { ClosedSessionView } from '@/data/sessionsRepo';
import { toDisplayDate } from '@/domain/formats';
import { weekdayOfDate } from '@/domain/occurrences';
import { useSessionState } from '@/hooks/useSessionState';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { errorMessage } from '@/ui/errorMessage';
import { Screen } from '@/ui/Screen';

const c = labels.closedSession;

/** Refus qui ferment la séance pour de bon (Q16 : DRAFT_IN_PROGRESS garde son texte et le bouton). */
const FINAL: Record<string, string> = {
  ALREADY_RECORDED: labels.errors.ALREADY_RECORDED,
  // Créneau, groupes ou saison changés entre l'ouverture et l'appui.
  NOT_FOUND: labels.errors.NOT_FOUND,
  NOT_A_SLOT_SESSION: labels.errors.NOT_FOUND,
  DATE_OUTSIDE_SEASON: labels.errors.NOT_FOUND,
};

type Props = {
  closed: ClosedSessionView;
  restorable: boolean;
  /** Appelé avant le retour : l'écran parent ne dit pas « Cet élément n'existe plus. ». */
  onRestored: () => void;
  onDone: () => void;
};

export const ClosedSession = ({ closed, restorable, onRestored, onDone }: Props) => {
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<{ text: string; final: boolean } | undefined>();
  const [leaving, setLeaving] = useState(false);
  const running = useRef(false);
  // Pendant l'écriture, ni « ‹ » ni le retour système : l'écran ne se quitte qu'une fois, à la fin.
  usePreventRemove(busy);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `onDone` relit le routeur à l'appel.
  useEffect(() => {
    if (leaving) onDone();
  }, [leaving]);

  const run = async (restore: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setRefusal(undefined);
    try {
      await restore();
      onRestored();
      setBusy(false);
      setLeaving(true);
    } catch (e) {
      const code = (e as { code?: unknown } | null)?.code;
      const text = typeof code === 'string' && Object.hasOwn(FINAL, code) ? FINAL[code] : undefined;
      setRefusal(text ? { text, final: true } : { text: errorMessage(e), final: false });
      running.current = false;
      setBusy(false);
    }
  };

  const day = labels.weekdaysAbbr[weekdayOfDate(closed.date) - 1] ?? '';
  const subtitle = (
    <Text style={styles.subtitle}>
      {c.when(day, toDisplayDate(closed.date))}
      <Text style={styles.state}>{labels.history.closedStates[closed.state]}</Text>
    </Text>
  );
  const shown = restorable && refusal?.final !== true && !leaving;

  return (
    <Screen
      title={closed.groupName ?? labels.history.removedGroup}
      subtitle={subtitle}
      onBack={busy || leaving ? undefined : onDone}
      error={refusal?.text}
    >
      <Card>
        <Text style={styles.text}>{c.messages[closed.state]}</Text>
      </Card>
      {shown && closed.slotId !== null && (
        <View style={styles.actions}>
          <RestoreButton
            slotId={closed.slotId}
            date={closed.date}
            disabled={busy}
            onPress={(restore) => void run(restore)}
          />
        </View>
      )}
    </Screen>
  );
};

type RestoreProps = {
  slotId: number;
  date: string;
  disabled: boolean;
  onPress: (restore: () => Promise<void>) => void;
};

/** Bouton seul : l'état de la séance n'est lu que pour une séance de créneau encore due. */
const RestoreButton = ({ slotId, date, disabled, onPress }: RestoreProps) => {
  const { restore } = useSessionState(slotId, date);
  return (
    <Button
      label={c.restore}
      variant="secondary"
      disabled={disabled}
      onPress={() => onPress(restore)}
    />
  );
};

const styles = StyleSheet.create({
  subtitle: { fontFamily: theme.fonts.digits, fontSize: 14, color: theme.colors.texteSecondaire },
  state: { fontFamily: theme.fonts.textSemi },
  text: { fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texte },
  actions: { marginTop: theme.spacing * 3 },
});
