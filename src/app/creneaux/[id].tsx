// Créneau hebdomadaire (EX-07) ou ponctuel (EX-33), à un ou plusieurs groupes (EX-34) : le
// formulaire est dans SlotForm (ticket 050) ; l'écran charge, enregistre et supprime. `nouveau` en
// crée un dans la saison active ; en modification, « Supprimer le créneau » après confirmation
// (décisions du 2026-11-27).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { toIsoDate } from '@/domain/formats';
import type { SlotInput } from '@/domain/slotRules';
import { useGroups } from '@/hooks/useGroups';
import { useSeasons } from '@/hooks/useSeasons';
import { useSlot, useSlots } from '@/hooks/useSlots';
import { Button } from '@/ui/Button';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { outsideSeason, withNewDate } from '@/ui/DateChips';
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

const t = labels.slotForm;
/** Code renvoyé par le dépôt → champ où l'afficher ; les autres, en erreur du formulaire. */
const FIELD_OF: Record<string, Field> = {
  WEEKDAY_INVALID: 'weekday',
  TIME_INVALID: 'startTime',
  DURATION_INVALID: 'durationMin',
  GROUP_REQUIRED: 'groupIds',
  GROUP_DUPLICATE: 'groupIds',
  DATES_REQUIRED: 'dates',
  DATE_INVALID: 'dates',
  DATE_DUPLICATE: 'dates',
  TOO_MANY_DATES: 'dates',
  DATE_OUTSIDE_SEASON: 'dates',
};

export default function SlotScreen() {
  const router = useRouter();
  const param = useLocalSearchParams<{ id: string }>().id;
  const isNew = param === 'nouveau';
  const today = toIsoDate(new Date());
  const { seasons, loadFailed: seasonsFailed } = useSeasons();
  const active = seasons?.find((s) => s.isActive);
  const existing = useSlot(!isNew && param && /^\d+$/.test(param) ? Number(param) : 0);
  const slot = isNew ? null : existing.slot;
  const { create } = useSlots(active?.id ?? null);
  const seasonId = isNew ? (active?.id ?? null) : (slot?.seasonId ?? null);
  const season = seasons?.find((s) => s.id === seasonId) ?? null;
  const { groups, loadFailed: groupsFailed } = useGroups(seasonId);

  const [values, setValues] = useState<SlotFormValues>(EMPTY_SLOT_FORM);
  const [filledId, setFilledId] = useState<number | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | undefined>();
  const [confirm, setConfirm] = useState<{ rollCallDraft: boolean; sessions: number } | null>(null);
  // Ticket 058a : modification qui effacera des séances non enregistrées, en attente d'accord.
  const [pending, setPending] = useState<{
    input: SlotInput;
    sent: SlotFormValues;
    sessions: number;
  } | null>(null);
  const [closing, setClosing] = useState(false);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!slot || slot.id === filledId) return;
    setValues({
      ...EMPTY_SLOT_FORM,
      // D3 : le type se lit sur le créneau, il ne change pas (Q6).
      oneOff: slot.weekday === null,
      weekday: slot.weekday,
      dates: slot.weekday === null ? slot.dates : [],
      start: slot.startTime,
      duration: labels.duration(slot.durationMin),
      groupIds: slot.groups.map((g) => g.id),
      place: slot.place ?? '',
      name: slot.name ?? '',
    });
    setFilledId(slot.id);
  }, [slot, filledId]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/creneaux'));
  const change = (patch: Partial<SlotFormValues>, cleared: FieldErrors = {}) => {
    setValues((v) => ({ ...v, ...patch }));
    setErrors((e) => ({ ...e, ...cleared }));
    setFormError(undefined);
  };

  /** Refus du dépôt (écriture ou impact) : sous le champ, ou en erreur du formulaire. */
  const fail = (e: unknown, sent: SlotFormValues) => {
    const code = (e as { code?: string } | null)?.code ?? '';
    const field = FIELD_OF[code];
    // D9 : la date hors saison est nommée grâce aux bornes chargées, sinon le texte générique.
    const outside = code === 'DATE_OUTSIDE_SEASON' ? outsideSeason(sent.dates, season) : null;
    // SEC-06 : lieu ou nom refusé par le dépôt, recontrôlés pour placer l'erreur. Inatteignable
    // aujourd'hui (le contrôle local de `save` refuse avant), gardé si les deux divergent.
    const texts = code === 'NAME_INVALID_CHAR' ? slotErrors(sent, ['place', 'name']) : {};
    if (outside !== null) setErrors({ dates: t.dateOutsideSeason(outside) });
    else if (field) setErrors({ [field]: errorMessage(e) });
    else if (Object.keys(texts).length > 0) setErrors(texts);
    // EX-14 (ticket 058a) : la modification empêcherait d'enregistrer l'appel en cours.
    else if (code === 'DRAFT_IN_PROGRESS') setFormError(labels.slotUpdate.draftInProgress);
    else setFormError(errorMessage(e));
    saving.current = false;
    setBusy(false);
  };

  /** Une action à la fois ; l'écran se ferme une fois l'écriture faite. */
  const run = async (action: () => Promise<unknown>, sent: SlotFormValues = values) => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      await action();
      setClosing(true);
      back();
    } catch (e) {
      fail(e, sent);
    }
  };

  /** Ticket 058a : confirmation seulement si la modification efface des séances (ABS-05). */
  const saveExisting = async (input: SlotInput, sent: SlotFormValues) => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const { sessions } = await existing.updateImpact(input, today);
      saving.current = false;
      setBusy(false);
      if (sessions > 0) setPending({ input, sent, sessions });
      else void run(() => existing.update(input, today), sent);
    } catch (e) {
      fail(e, sent);
    }
  };

  const save = () => {
    let sent = values;
    // D8 : une date tapée mais pas ajoutée l'est à l'enregistrement ; refusée, rien n'est envoyé.
    if (values.oneOff && values.dateText.trim() !== '') {
      const next = withNewDate(values.dates, values.dateText, season);
      if ('error' in next) {
        setErrors({ ...slotErrors(values), dates: next.error });
        return;
      }
      sent = { ...values, dates: next.dates, dateText: '' };
      setValues(sent);
    }
    const found = slotErrors(sent);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const input = slotInput(sent);
    if (isNew) void run(() => create(input, today), sent);
    else void saveExisting(input, sent);
  };

  const askRemoval = async () => {
    try {
      setConfirm(await existing.deletionImpact());
    } catch (e) {
      setFormError(errorMessage(e));
    }
  };

  const notFound = !isNew && !closing && existing.loaded && slot === null;
  const noSeason = isNew && seasons !== null && active === undefined;
  const loadFailed = seasonsFailed || groupsFailed || (!isNew && existing.loadFailed);
  const error = loadFailed
    ? labels.common.loadFailed
    : notFound
      ? labels.errors.NOT_FOUND
      : formError;
  // D4, D6 : groupes actifs par nom, puis les archivés déjà liés au créneau (gardés, recochables).
  const choices = [
    ...(groups ?? []).map((g) => ({ id: g.id, name: g.name, archived: false })),
    ...(slot?.groups ?? [])
      .filter((g) => !groups?.some((x) => x.id === g.id))
      .map((g) => ({ ...g, archived: true })),
  ];
  // Aucun groupe à proposer : le formulaire ne pourrait pas être enregistré (D14).
  const noGroup = groups !== null && choices.length === 0;
  // D12 (changée après contradiction) : un ponctuel se nomme par son nom s'il en a un, sinon
  // par ses dates courtes et l'heure, ou « 12 dates » au-delà de 4 ; jamais par un jour vide.
  const title = !slot
    ? t.createTitle
    : slot.weekday !== null
      ? t.editTitle(labels.weekdays[slot.weekday - 1] ?? '', slot.startTime)
      : (slot.name ??
        (slot.dates.length > 4
          ? t.manyDatesTitle(slot.dates.length)
          : t.editTitle(labels.slots.shortDates(slot.dates), slot.startTime)));
  // Revue du 050 : en modification, le formulaire attend ses valeurs et les groupes (sinon un
  // groupe actif paraîtrait « · Archivé » et le formulaire vide, le temps d'un rendu).
  const ready =
    groups !== null && (isNew ? active !== undefined : slot !== null && slot.id === filledId);

  return (
    <Screen title={title} onBack={back} error={error}>
      {noSeason && <Text style={styles.text}>{labels.slots.noActiveSeason}</Text>}
      {noGroup && (
        <>
          <Text style={styles.text}>{labels.slots.noGroup}</Text>
          <Button label={labels.slots.toGroups} onPress={() => router.push('/groupes')} />
        </>
      )}
      {ready && !noGroup && (
        <>
          <SlotForm
            values={values}
            errors={errors}
            onChange={change}
            kindSwitch={isNew}
            groups={choices}
            season={season}
          />
          <Button label={isNew ? t.create : labels.common.save} disabled={busy} onPress={save} />
          {!isNew && (
            <Button
              label={t.delete}
              variant="destructiveSecondary"
              disabled={busy}
              onPress={() => void askRemoval()}
            />
          )}
        </>
      )}
      {confirm && (
        <ConfirmDialog
          visible
          title={labels.slotDeletion.title}
          message={
            confirm.sessions > 0
              ? `${labels.slotDeletion.message(confirm.rollCallDraft)}\n\n${labels.slotDeletion.sessions(confirm.sessions)}`
              : labels.slotDeletion.message(confirm.rollCallDraft)
          }
          note={labels.slotDeletion.note}
          cancelLabel={labels.common.keep}
          confirmLabel={labels.slotDeletion.confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            setConfirm(null);
            void run(existing.remove);
          }}
        />
      )}
      {pending && (
        <ConfirmDialog
          visible
          title={labels.slotUpdate.title}
          message={labels.slotDeletion.sessions(pending.sessions)}
          note={labels.slotUpdate.note}
          cancelLabel={labels.common.keep}
          confirmLabel={labels.slotUpdate.confirm}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            setPending(null);
            void run(() => existing.update(pending.input, today), pending.sent);
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texte },
});
