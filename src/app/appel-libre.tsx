// Nouvel appel (maquette appel-libre, EX-39, ticket 085, décisions du porteur du 2026-12-03) :
// formulaire d'un créneau ponctuel d'une seule date, créé au bouton, puis son appel ouvert par
// `/appel?creneau=&date=`. Date préremplie à aujourd'hui, modifiable vers le passé, jamais future,
// dans la saison active ; début à l'heure de l'ouverture, refusé le jour même s'il est après
// maintenant (EX-36) ; durée préremplie à 90 minutes. Si l'appel est abandonné, le créneau reste
// (EX-38). Un groupe choisi déjà appelé ce jour-là : prévenir, laisser choisir (2026-11-27).
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { joinFr } from '@/config/libelles/outils';
import { theme } from '@/config/theme';
import { parseDisplayDate, toDisplayDate, toIsoDate, toLocalTime } from '@/domain/formats';
import type { SlotInput } from '@/domain/slotRules';
import { normalizeTime } from '@/domain/slots';
import { useGroups } from '@/hooks/useGroups';
import { useRollCall } from '@/hooks/useRollCall';
import { useSeasons } from '@/hooks/useSeasons';
import { useSlots } from '@/hooks/useSlots';
import { Button } from '@/ui/Button';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { errorMessage } from '@/ui/errorMessage';
import { Screen } from '@/ui/Screen';
import {
  EMPTY_SLOT_FORM,
  type Field,
  type FieldErrors,
  SlotForm,
  type SlotFormValues,
  slotErrors,
  slotInput,
} from '@/ui/SlotForm';
import { TextField } from '@/ui/TextField';

const t = labels.freeRollCall;
/** Champs vérifiés par `SlotForm` ; la date unique est vérifiée par l'écran. */
const FIELDS: Field[] = ['startTime', 'durationMin', 'groupIds', 'place', 'name'];
/** Décision du 2026-12-03 (079, changée après contradiction) : durée préremplie, modifiable. */
const DEFAULT_DURATION = '90';

type Duplicate = { names: string; date: string; input: SlotInput };

export default function FreeRollCallScreen() {
  const router = useRouter();
  const { seasons, loadFailed } = useSeasons();
  const season = seasons?.find((s) => s.isActive) ?? null;
  const { groups, loadFailed: groupsFailed } = useGroups(season?.id ?? null);
  const { create } = useSlots(season?.id ?? null);
  const { isGroupRecorded } = useRollCall();
  // Une lecture de l'horloge à l'ouverture pour préremplir (CONV-11) ; une autre au bouton.
  const [values, setValues] = useState<SlotFormValues>(() => {
    const now = new Date();
    return {
      ...EMPTY_SLOT_FORM,
      oneOff: true,
      start: toLocalTime(now),
      duration: DEFAULT_DURATION,
    };
  });
  const [date, setDate] = useState(() => toDisplayDate(toIsoDate(new Date())));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dateError, setDateError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [duplicate, setDuplicate] = useState<Duplicate | null>(null);
  const [busy, setBusy] = useState(false);
  // Un double appui ne crée pas deux créneaux.
  const saving = useRef(false);

  const change = (patch: Partial<SlotFormValues>, cleared: FieldErrors = {}) => {
    setValues((v) => ({ ...v, ...patch }));
    setErrors((e) => ({ ...e, ...cleared }));
    setFormError(undefined);
  };

  /** Crée le créneau (`today` lu au moment même), puis ouvre son appel. */
  const createAndOpen = async (input: SlotInput, iso: string) => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const id = await create(input, toIsoDate(new Date()));
      router.push({ pathname: '/appel', params: { creneau: id, date: iso } });
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const dateProblem = (iso: string | null, today: string): string | undefined => {
    if (iso === null) return labels.errors.DATE_INVALID;
    if (iso > today) return labels.errors.DATE_IN_FUTURE;
    if (season && (iso < season.startDate || iso > season.endDate))
      return labels.errors.DATE_OUTSIDE_SEASON;
    return undefined;
  };

  const submit = async () => {
    const now = new Date();
    const today = toIsoDate(now);
    const iso = parseDisplayDate(date);
    const problem = dateProblem(iso, today);
    const sent = { ...values, dates: iso === null ? [] : [iso] };
    const found = slotErrors(sent, FIELDS);
    // EX-36 : le jour même, l'appel d'un début à venir ne s'enregistrerait pas.
    if (!found.startTime && iso === today && normalizeTime(values.start) > toLocalTime(now))
      found.startTime = t.startInFuture;
    setDateError(problem);
    setErrors(found);
    if (iso === null || problem !== undefined || Object.keys(found).length > 0) return;
    try {
      const recorded: string[] = [];
      for (const g of groups ?? [])
        if (values.groupIds.includes(g.id) && (await isGroupRecorded(g.id, iso)))
          recorded.push(g.name);
      const input = slotInput(sent);
      if (recorded.length > 0) setDuplicate({ names: joinFr(recorded), date: iso, input });
      else await createAndOpen(input, iso);
    } catch (e) {
      setFormError(errorMessage(e));
    }
  };

  const ready = season !== null && groups !== null && groups.length > 0;

  return (
    <Screen
      title={t.title}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      error={loadFailed || groupsFailed ? labels.common.loadFailed : formError}
    >
      <Text style={styles.help}>{t.help}</Text>
      {seasons !== null && season === null && <Text style={styles.help}>{t.noSeason}</Text>}
      {groups !== null && groups.length === 0 && <Text style={styles.help}>{t.noGroup}</Text>}
      {ready && (
        <>
          <SlotForm
            values={values}
            errors={errors}
            onChange={change}
            kindSwitch={false}
            groups={groups.map((g) => ({ id: g.id, name: g.name, archived: false }))}
            season={season}
            dateField={
              <TextField
                label={t.date}
                mono
                placeholder={labels.memberForm.datePlaceholder}
                value={date}
                onChangeText={(v) => {
                  setDate(v);
                  setDateError(undefined);
                  setFormError(undefined);
                }}
                error={dateError}
              />
            }
          />
          <Button label={t.submit} disabled={busy} onPress={() => void submit()} />
        </>
      )}
      {duplicate && (
        <ConfirmDialog
          visible
          harmless
          title={t.duplicateTitle}
          message={t.duplicateMessage(duplicate.names, toDisplayDate(duplicate.date))}
          cancelLabel={labels.common.cancel}
          confirmLabel={t.duplicateConfirm}
          onCancel={() => setDuplicate(null)}
          onConfirm={() => {
            setDuplicate(null);
            void createAndOpen(duplicate.input, duplicate.date);
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    color: theme.colors.texteSecondaire,
    marginVertical: theme.spacing * 2,
  },
});
