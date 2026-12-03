// Nouvel appel (maquette appel-libre, EX-39, ticket 085, décisions du porteur du 2026-12-03) :
// formulaire d'un créneau ponctuel d'une seule date, créé au bouton, puis son appel ouvert par
// `/appel?creneau=&date=`. Date préremplie à aujourd'hui, modifiable vers le passé, jamais future,
// dans la saison active ; début à l'heure actuelle, refusé le jour même s'il est après maintenant
// (EX-36) ; durée préremplie à 90 minutes. Si l'appel est abandonné, le créneau reste (EX-38).
// Un groupe choisi déjà appelé ce jour-là : prévenir, laisser choisir (2026-11-27). Un autre appel
// en cours : refusé avant de créer (EX-14, réponse du porteur du 2026-12-03, Q1 du 085).
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { joinFr } from '@/config/libelles/outils';
import { theme } from '@/config/theme';
import { parseDisplayDate, toDisplayDate, toIsoDate, toLocalTime } from '@/domain/formats';
import type { SlotInput } from '@/domain/slotRules';
import { normalizeTime } from '@/domain/slots';
import { useGroups } from '@/hooks/useGroups';
import { useDraftInProgress, useRollCall } from '@/hooks/useRollCall';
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

/** Saisie envoyée : créneau et date de l'appel, comparés pour rouvrir le même créneau. */
type Sent = { input: SlotInput; date: string; key: string };
type Duplicate = { names: string; date: string };
/** Créneau créé par l'écran : sa saisie comparée, la date et la fin de sa séance. */
type Created = { id: number; key: string; date: string; end: Date };

/** Date et heure du moment, pour préremplir (une lecture de l'horloge, CONV-11). */
const fresh = () => {
  const now = new Date();
  return { date: toDisplayDate(toIsoDate(now)), start: toLocalTime(now) };
};

/** Fin de la séance (début + durée), à l'heure locale. */
const sessionEnd = (iso: string, input: SlotInput): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  const [h, min] = input.startTime.split(':').map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1, h ?? 0, (min ?? 0) + input.durationMin);
};

/**
 * Saisie comparée pour rouvrir le créneau créé : groupes triés, lieu et nom sans les espaces
 * autour ; un début laissé à l'heure proposée (remise à l'heure au retour) ne compte pas.
 */
const comparedKey = (input: SlotInput, iso: string, startEdited: boolean): string =>
  JSON.stringify([
    startEdited ? input.startTime : null,
    input.durationMin,
    [...input.groupIds].sort((a, b) => a - b),
    (input.place ?? '').trim(),
    (input.name ?? '').trim(),
    iso,
  ]);

export default function FreeRollCallScreen() {
  const router = useRouter();
  const { seasons, loadFailed } = useSeasons();
  const season = seasons?.find((s) => s.isActive) ?? null;
  const { groups, loadFailed: groupsFailed } = useGroups(season?.id ?? null);
  const { slots, create } = useSlots(season?.id ?? null);
  const { isGroupRecorded, sessionState } = useRollCall();
  const { inProgress, loaded: draftLoaded, loadFailed: draftFailed } = useDraftInProgress();
  // Tant que le brouillon n'est pas lu (ni en échec), le bouton reste inactif (EX-14).
  const draftRead = draftLoaded || draftFailed;
  // Une seule lecture de l'horloge pour préremplir (CONV-11).
  const [initial] = useState(fresh);
  const [values, setValues] = useState<SlotFormValues>(() => ({
    ...EMPTY_SLOT_FORM,
    oneOff: true,
    start: initial.start,
    duration: DEFAULT_DURATION,
  }));
  const [date, setDate] = useState(initial.date);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dateError, setDateError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [duplicate, setDuplicate] = useState<Duplicate | null>(null);
  const [busy, setBusy] = useState(false);
  // Un double appui ne crée pas deux créneaux : tenu du premier appui jusqu'au refus, à l'erreur,
  // ou au retour sur l'écran après l'ouverture de l'appel.
  const saving = useRef(false);
  // Date et début saisis à la main : gardés au retour sur l'écran.
  const edited = useRef({ date: false, start: false });
  // Créneau que l'écran vient de créer : rouvert si on revalide la même saisie (revue du 085).
  const created = useRef<Created | null>(null);

  const hold = () => {
    saving.current = true;
    setBusy(true);
  };
  const release = () => {
    saving.current = false;
    setBusy(false);
  };

  // Retour sur l'écran (appel quitté) : bouton rendu, date et début non modifiés remis à l'heure.
  useFocusEffect(
    useCallback(() => {
      saving.current = false;
      setBusy(false);
      const now = fresh();
      if (!edited.current.date) setDate(now.date);
      if (!edited.current.start) setValues((v) => ({ ...v, start: now.start }));
    }, []),
  );

  const change = (patch: Partial<SlotFormValues>, cleared: FieldErrors = {}) => {
    if ('start' in patch) edited.current.start = true;
    setValues((v) => ({ ...v, ...patch }));
    setErrors((e) => ({ ...e, ...cleared }));
    setFormError(undefined);
  };

  const openCall = (id: number, iso: string) =>
    router.push({ pathname: '/appel', params: { creneau: id, date: iso } });

  /** Crée le créneau (`today` lu au moment même), puis ouvre son appel ; garde déjà tenue. */
  const createAndOpen = async ({ input, date: iso, key }: Sent) => {
    try {
      const id = await create(input, toIsoDate(new Date()));
      created.current = { id, key, date: iso, end: sessionEnd(iso, input) };
      openCall(id, iso);
    } catch (e) {
      setFormError(errorMessage(e));
      release();
    }
  };

  const dateProblem = (iso: string | null, today: string): string | undefined => {
    if (iso === null) return labels.errors.DATE_INVALID;
    if (iso > today) return labels.errors.DATE_IN_FUTURE;
    if (season && (iso < season.startDate || iso > season.endDate))
      return labels.errors.DATE_OUTSIDE_SEASON;
    return undefined;
  };

  /** Saisie valide à envoyer, ou `null` (erreurs affichées sous leurs champs). */
  const validate = (): Sent | null => {
    const now = new Date();
    const today = toIsoDate(now);
    const iso = parseDisplayDate(date);
    const problem = dateProblem(iso, today);
    const filled = { ...values, dates: iso === null ? [] : [iso] };
    const found = slotErrors(filled, FIELDS);
    // EX-36 : le jour même, l'appel d'un début à venir ne s'enregistrerait pas.
    if (!found.startTime && iso === today && normalizeTime(values.start) > toLocalTime(now))
      found.startTime = t.startInFuture;
    setDateError(problem);
    setErrors(found);
    if (iso === null || problem !== undefined || Object.keys(found).length > 0) return null;
    const input = slotInput(filled);
    return { input, date: iso, key: comparedKey(input, iso, edited.current.start) };
  };

  /** Brouillon illisible ou autre appel en cours (EX-14) : refusé, message en tête de l'écran. */
  const blocked = (): boolean => {
    const problem = draftFailed
      ? labels.common.loadFailed
      : inProgress
        ? labels.errors.DRAFT_IN_PROGRESS
        : undefined;
    if (problem !== undefined) setFormError(problem);
    return problem !== undefined;
  };

  /**
   * Seconde revue du 085 : le créneau créé se rouvre s'il existe encore, sans appel enregistré ni
   * annulation, pas fini, et sans autre appel en cours (son propre brouillon est repris).
   */
  const reopenable = async (c: Created): Promise<boolean> => {
    if (!slots?.some((slot) => slot.id === c.id) || c.end <= new Date()) return false;
    if (inProgress && (inProgress.slotId !== c.id || inProgress.date !== c.date)) return false;
    const state = await sessionState(c.id, c.date);
    return state === null || state === 'prepared';
  };

  const submit = async () => {
    if (saving.current || !draftRead) return;
    hold();
    const sent = validate();
    if (sent === null) return release();
    try {
      const c = created.current;
      if (c?.key === sent.key && (await reopenable(c))) return openCall(c.id, c.date);
      created.current = null;
      if (blocked()) return release();
      const recorded: string[] = [];
      for (const g of groups ?? [])
        if (values.groupIds.includes(g.id) && (await isGroupRecorded(g.id, sent.date)))
          recorded.push(g.name);
      if (recorded.length === 0) return await createAndOpen(sent);
      setDuplicate({ names: joinFr(recorded), date: sent.date });
      release();
    } catch (e) {
      setFormError(errorMessage(e));
      release();
    }
  };

  /** « Faire un autre appel » : saisie et appel en cours revérifiés avant de créer. */
  const confirmDuplicate = async () => {
    if (saving.current) return;
    hold();
    const sent = validate();
    if (sent === null || blocked()) return release();
    await createAndOpen(sent);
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
                format="date"
                placeholder={labels.memberForm.datePlaceholder}
                value={date}
                onChangeText={(v) => {
                  edited.current.date = true;
                  setDate(v);
                  setDateError(undefined);
                  setFormError(undefined);
                  // Le refus du début dépend de la date : il tombe avec elle.
                  setErrors((e) =>
                    e.startTime === t.startInFuture ? { ...e, startTime: undefined } : e,
                  );
                }}
                error={dateError}
              />
            }
          />
          <Button label={t.submit} disabled={busy || !draftRead} onPress={() => void submit()} />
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
            void confirmDuplicate();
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
