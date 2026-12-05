// « Rétablir la séance » (maquette Séance annulée : rétablir, EX-38, ticket 057) : séance annulée
// ou non planifiée ouverte depuis l'historique (frise au 060). Rétablir passe par le dépôt des états
// (054a, sessionStatesRepo, sans relire l'état) : une séance passée redevient un appel manquant, une préparation revient
// intacte. Sans confirmation : rien de visible n'est effacé (054a F2, ABS-05). Bouton masqué si la
// séance n'est plus due (saison inactive, créneau supprimé, date hors du créneau) ; un refus final
// à l'appui est dit, puis le bouton est retiré. Après une réussite, retour sans message (décision
// du porteur du 2026-12-01). Seul `slotId` irait dans un journal (ABS-04).
import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { DataError } from '@/data/errors';
import { sessionStatesRepo } from '@/data/sessionStatesRepo';
import type { ClosedSessionView } from '@/data/sessionsRepo';
import { toDisplayDate, toIsoDate, toLocalTime } from '@/domain/formats';
import { weekdayOfDate } from '@/domain/occurrences';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { afterErasingChange } from '@/hooks/safetyCopyTrigger';
import { useDatabase } from '@/hooks/useDatabase';
import { useDraftInProgress } from '@/hooks/useRollCall';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { errorMessage } from '@/ui/errorMessage';
import { Screen } from '@/ui/Screen';

const c = labels.closedSession;

/** Refus qui ferment la séance pour de bon (Q16 : DRAFT_IN_PROGRESS garde le bouton, texte du 065). */
const FINAL: Record<string, string> = {
  ALREADY_RECORDED: labels.errors.ALREADY_RECORDED,
  // Créneau, groupes ou saison changés entre l'ouverture et l'appui.
  NOT_FOUND: labels.errors.NOT_FOUND,
  NOT_A_SLOT_SESSION: labels.errors.NOT_FOUND,
  DATE_OUTSIDE_SEASON: labels.errors.NOT_FOUND,
};

/** Refus à l'appui : son texte, ou l'appel en cours de cette séance (texte choisi à l'affichage). */
type Refusal = { text: string; final: boolean } | { code: 'DRAFT_IN_PROGRESS'; final: false };

type Props = {
  closed: ClosedSessionView;
  restorable: boolean;
  /**
   * Vrai avant l'écriture, faux si elle échoue : l'écran parent garde la séance affichée, sans
   * « Cet élément n'existe plus. », même si son rechargement finit avant la fin de l'écriture.
   */
  onRestoring: (restoring: boolean) => void;
  onDone: () => void;
};

export const ClosedSession = ({ closed, restorable, onRestoring, onDone }: Props) => {
  const db = useDatabase();
  const draft = useDraftInProgress();
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | undefined>();
  const [leaving, setLeaving] = useState(false);
  const running = useRef(false);
  // Pendant l'écriture, ni « ‹ » ni le retour système : l'écran ne se quitte qu'une fois, à la fin.
  usePreventRemove(busy);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `onDone` relit le routeur à l'appel.
  useEffect(() => {
    if (leaving) onDone();
  }, [leaving]);

  const restore = async (slotId: number) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setRefusal(undefined);
    onRestoring(true);
    try {
      if (!db) throw new DataError('DB_NOT_READY');
      // Date et heure de l'appareil lues à l'appui (CONV-11), comme useSessionState.
      const now = new Date();
      await sessionStatesRepo(db, { date: toIsoDate(now), time: toLocalTime(now) }).restore(
        slotId,
        closed.date,
      );
      notifyDataChanged();
      // ABS-05 (111o) : rétablir peut effacer des présences : la copie de secours l'est toujours,
      // sans l'attendre ; seul chemin d'écran de `restore`.
      void afterErasingChange(db);
      setBusy(false);
      setLeaving(true);
    } catch (e) {
      const code = (e as { code?: unknown } | null)?.code;
      const text = typeof code === 'string' && Object.hasOwn(FINAL, code) ? FINAL[code] : undefined;
      // EX-14 F-13 (065) : le dépôt ne refuse DRAFT_IN_PROGRESS que pour le brouillon de cette
      // séance (même créneau, même date) : le bouton reste ; texte choisi à l'affichage (066d).
      const other: Refusal =
        code === 'DRAFT_IN_PROGRESS'
          ? { code, final: false }
          : { text: errorMessage(e), final: false };
      setRefusal(text ? { text, final: true } : other);
      onRestoring(false);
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
  const slotId = closed.slotId;
  // EX-14 (066d) : brouillon de cette séance, lu sans échec, qui ne peut plus être repris : il ne
  // peut plus être enregistré. Sinon (pas encore lu, relecture en échec, repris) : le texte du 065.
  const read = draft.loaded && !draft.loadFailed ? draft.inProgress : null;
  const unrecordable =
    read?.slotId === closed.slotId && read.date === closed.date && !read.resumable;
  const busyText = unrecordable ? labels.draft.notRecordable : labels.draft.sameSession;
  const refusalText = refusal && ('code' in refusal ? busyText : refusal.text);
  const shown = restorable && refusal?.final !== true && !leaving;

  return (
    <Screen
      title={closed.sessionName ?? labels.history.removedGroup}
      subtitle={subtitle}
      onBack={busy || leaving ? undefined : onDone}
      error={refusalText}
    >
      <Card>
        <Text style={styles.text}>{c.messages[closed.state]}</Text>
      </Card>
      {shown && slotId !== null && (
        <View style={styles.actions}>
          <Button
            label={c.restore}
            variant="secondary"
            disabled={busy}
            onPress={() => void restore(slotId)}
          />
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  subtitle: { fontFamily: theme.fonts.digits, fontSize: 14, color: theme.colors.texteSecondaire },
  state: { fontFamily: theme.fonts.textSemi },
  text: { fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texte },
  actions: { marginTop: theme.spacing * 3 },
});
