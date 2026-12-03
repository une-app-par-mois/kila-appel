// « Que s'est-il passé ? » (maquette Annuler une séance, EX-38, ticket 056) : une séance de
// créneau est annulée ou marquée non planifiée (sans motif, Q7), ou gardée sans rien écrire.
// Ouvert depuis la carte de la séance de l’accueil ou un appel manquant, et, pour une séance à venir
// (jusqu'à J+7), depuis l'écran de préparation (ticket 062, qui rend ensuite la main à
// l'accueil) ou par l'appui long, ou l'action du lecteur d'écran, sur une pastille « À venir » ou
// « Préparée » de la frise (ticket 062b) ; tant qu'aucun appel n'est enregistré (Q5) ; les
// règles sont celles du dépôt (054a), qui garde une préparation. Paramètres validés avant toute
// lecture ; un refus lu à l'ouverture s'affiche sans issue. Après une réussite, retour
// à l'écran précédent, sans message. Seul `slotId` irait dans un journal (ABS-04).
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { isIsoDate, toDisplayDate } from '@/domain/formats';
import { slotDates, weekdayOfDate } from '@/domain/occurrences';
import { slotSessionName } from '@/domain/sessionNames';
import { isId } from '@/domain/validation';
import { useGroups } from '@/hooks/useGroups';
import { useDraftInProgress } from '@/hooks/useRollCall';
import { useSeasons } from '@/hooks/useSeasons';
import { useSessionState } from '@/hooks/useSessionState';
import { useSlot } from '@/hooks/useSlots';
import { Button } from '@/ui/Button';
import { errorMessage } from '@/ui/errorMessage';
import { Screen } from '@/ui/Screen';

const c = labels.cancelSession;

/** Refus qui ferment la séance pour de bon : plus aucune issue, ni à l'ouverture ni à l'appui. */
const FINAL: Record<string, string> = {
  ALREADY_RECORDED: c.recorded,
  SESSION_CANCELLED: labels.errors.SESSION_CANCELLED,
  SESSION_UNSCHEDULED: labels.errors.SESSION_UNSCHEDULED,
  // Créneau ou saison changés entre l'ouverture et l'appui.
  NOT_A_SLOT_SESSION: labels.errors.NOT_FOUND,
  DATE_OUTSIDE_SEASON: labels.errors.NOT_FOUND,
  NOT_FOUND: labels.errors.NOT_FOUND,
};
const STATE_CODE = {
  recorded: 'ALREADY_RECORDED',
  cancelled: 'SESSION_CANCELLED',
  unscheduled: 'SESSION_UNSCHEDULED',
} as const;

export default function CancelSessionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ creneau?: string; date?: string }>();
  const slotId = Number(params.creneau);
  const date = typeof params.date === 'string' ? params.date : '';
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!isId(slotId) || !isIsoDate(date))
    return <Screen title={c.title} onBack={back} error={labels.errors.NOT_FOUND} />;
  return <CancelSession slotId={slotId} date={date} onDone={back} />;
}

/** Refus à l'appui : son texte, ou l'appel en cours de cette séance (texte choisi à l'affichage). */
type Refusal = { text: string; final: boolean } | { code: 'DRAFT_IN_PROGRESS'; final: false };

type Props = { slotId: number; date: string; onDone: () => void };

const CancelSession = ({ slotId, date, onDone }: Props) => {
  const { seasons, loadFailed: seasonsFailed } = useSeasons();
  const active = seasons?.find((s) => s.isActive) ?? null;
  const { slot, loaded: slotLoaded, loadFailed: slotFailed } = useSlot(slotId);
  const { groups, loadFailed: groupsFailed } = useGroups(active?.id ?? null);
  const { session, loaded, loadFailed, cancel, unschedule } = useSessionState(slotId, date);
  const draft = useDraftInProgress();
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | undefined>();
  const [leaving, setLeaving] = useState(false);
  const running = useRef(false);
  // Pendant l'écriture, ni « ‹ » ni le retour système : l'écran ne se quitte qu'une fois, à la fin.
  usePreventRemove(busy);
  // Retour une fois le blocage levé (effet déclaré après usePreventRemove), une seule fois.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `onDone` relit le routeur à l'appel.
  useEffect(() => {
    if (leaving) onDone();
  }, [leaving]);

  const failed = seasonsFailed || slotFailed || groupsFailed || loadFailed;
  const ready = seasons !== null && slotLoaded && loaded && (active === null || groups !== null);
  // Comme la carte de la séance : seuls les groupes actifs du créneau. Le sous-titre dit le nom du
  // créneau, sinon ces groupes dans l'ordre de l'appel (`slotSessionName` les trie, Q17, 066b).
  const activeIds = new Set((groups ?? []).map((g) => g.id));
  const shown = slot ? slot.groups.filter((g) => activeIds.has(g.id)) : [];
  // Créneau hors de la saison active, ou date qui n'est pas une séance du créneau dans la saison
  // (même contrôle que le dépôt, 054a, dates futures comprises) : rien à proposer.
  const found =
    slot !== null &&
    active !== null &&
    slot.seasonId === active.id &&
    shown.length > 0 &&
    slotDates(slot, active, date, date).includes(date);
  const state = session?.state;
  const closed = state === 'recorded' || state === 'cancelled' || state === 'unscheduled';
  const opening = !ready
    ? undefined
    : !found
      ? labels.errors.NOT_FOUND
      : closed
        ? FINAL[STATE_CODE[state]]
        : undefined;
  // EX-14 (066d) : brouillon de cette séance, lu sans échec, qui ne peut plus être repris : il ne
  // peut plus être enregistré. Sinon (pas encore lu, relecture en échec, repris) : le texte du 065.
  const read = draft.loaded && !draft.loadFailed ? draft.inProgress : null;
  const unrecordable = read?.slotId === slotId && read.date === date && !read.resumable;
  const busyText = unrecordable ? labels.draft.notRecordable : labels.draft.sameSession;
  const refusalText = refusal && ('code' in refusal ? busyText : refusal.text);
  const error = failed ? labels.common.loadFailed : (opening ?? refusalText);
  const final = opening !== undefined || refusal?.final === true;

  const run = async (action: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setRefusal(undefined);
    try {
      await action();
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
      running.current = false;
      setBusy(false);
    }
  };

  const subtitle =
    found && slot ? (
      <Text style={styles.subtitle}>
        {c.subtitle(
          slotSessionName(slot.name, shown),
          labels.weekdaysAbbr[weekdayOfDate(date) - 1] ?? '',
          toDisplayDate(date),
          slot.startTime,
        )}
      </Text>
    ) : undefined;

  return (
    <Screen
      title={c.title}
      subtitle={subtitle}
      onBack={busy || leaving ? undefined : onDone}
      error={error}
    >
      {ready && !failed && !final && (
        <View style={styles.issues}>
          <Button
            label={c.cancelled}
            variant="choice"
            disabled={busy || leaving}
            onPress={() => void run(cancel)}
          />
          <Button
            label={c.unscheduled}
            variant="choice"
            accessibilityHint={c.unscheduledHint}
            disabled={busy || leaving}
            onPress={() => void run(unschedule)}
          />
          {/* Déjà lue en aide du bouton (NF-06) : pas une seconde fois. */}
          <Text
            style={styles.hint}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {c.unscheduledHint}
          </Text>
          <Button label={c.keep} disabled={busy || leaving} onPress={onDone} />
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  subtitle: { fontFamily: theme.fonts.digits, fontSize: 14, color: theme.colors.texteSecondaire },
  issues: { gap: theme.spacing * 2, marginTop: theme.spacing * 4 },
  hint: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: -theme.spacing,
    marginBottom: theme.spacing * 2,
  },
});
