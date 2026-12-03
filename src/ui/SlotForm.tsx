// Formulaire d'un créneau (maquettes Créneau récurrent, Modification d'un créneau, Créneau
// ponctuel ; EX-07, EX-33, EX-34, ticket 050) : bascule du type à la création seulement (Q6),
// jour ou dates, début, durée, groupes (plusieurs), lieu et nom facultatifs. Les valeurs vivent
// dans l'écran, qui enregistre ; chaque erreur s'affiche sous son champ (NF-06). Nouvel appel
// (ticket 085, EX-39) : un champ de date unique remplace le jour ou les dates (`dateField`).
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { type SlotInput, validateSlot } from '@/domain/slotRules';
import { parseDuration } from '@/domain/slots';
import { InputError } from '@/domain/validation';
import { DateChips, type SeasonBounds, withNewDate } from '@/ui/DateChips';
import { FilterChip } from '@/ui/FilterChip';
import { FieldError, FieldLabel, TextField } from '@/ui/TextField';

const t = labels.slotForm;

export type Field =
  | 'weekday'
  | 'dates'
  | 'startTime'
  | 'durationMin'
  | 'groupIds'
  | 'place'
  | 'name';
export type FieldErrors = Partial<Record<Field, string>>;

/** Saisie en cours. D2 : le jour et les dates restent en mémoire quand on change de type. */
export type SlotFormValues = {
  oneOff: boolean;
  weekday: number | null;
  /** Dates ajoutées (AAAA-MM-JJ, triées) ; `dateText` : la date en cours de saisie. */
  dates: string[];
  dateText: string;
  start: string;
  duration: string;
  groupIds: number[];
  place: string;
  name: string;
};

export const EMPTY_SLOT_FORM: SlotFormValues = {
  oneOff: false,
  weekday: null,
  dates: [],
  dateText: '',
  start: '',
  duration: '',
  groupIds: [],
  place: '',
  name: '',
};

/** Groupe proposé ; `archived` : archivé, mais déjà lié au créneau (gardé, D6). */
export type GroupChoice = { id: number; name: string; archived: boolean };

/** D2, D3 : seul le champ du type affiché est envoyé ; un ponctuel part `{ weekday: null, dates }`. */
export const slotInput = (v: SlotFormValues): SlotInput => {
  const common = {
    startTime: v.start,
    durationMin: parseDuration(v.duration) ?? Number.NaN,
    place: v.place,
    name: v.name,
    groupIds: v.groupIds,
  };
  return v.oneOff
    ? { ...common, weekday: null, dates: v.dates }
    : { ...common, weekday: v.weekday ?? 0 };
};

// Toutes les erreurs sous leurs champs : chacun vérifié seul, les autres valides (SEC-06, 044c).
const VALID: SlotInput = {
  weekday: 1,
  startTime: '00:00',
  durationMin: 1,
  place: null,
  name: null,
  groupIds: [1],
};
const probe = (input: SlotInput, field: Field): SlotInput =>
  field === 'dates' || field === 'weekday'
    ? input.weekday === null
      ? { ...VALID, weekday: null, dates: input.dates }
      : { ...VALID, weekday: input.weekday }
    : ({ ...VALID, [field]: input[field] } as SlotInput);

/** Erreurs des champs du type affiché (ou de `fields`), placées sous leur champ. */
export const slotErrors = (values: SlotFormValues, fields?: Field[]): FieldErrors => {
  const input = slotInput(values);
  const kind: Field = values.oneOff ? 'dates' : 'weekday';
  const found: FieldErrors = {};
  for (const field of fields ?? [kind, 'startTime', 'durationMin', 'groupIds', 'place', 'name']) {
    try {
      validateSlot(probe(input, field));
    } catch (e) {
      if (e instanceof InputError)
        found[field] =
          field === 'place' && e.code === 'NAME_INVALID_CHAR'
            ? t.placeInvalidChar
            : labels.errors[e.code];
    }
  }
  return found;
};

type Props = {
  values: SlotFormValues;
  errors: FieldErrors;
  /** Change des valeurs ; `errors` remplace les erreurs nommées (`undefined` : effacée). */
  onChange: (patch: Partial<SlotFormValues>, errors?: FieldErrors) => void;
  /** Q6 : bascule du type, à la création seulement. */
  kindSwitch: boolean;
  groups: GroupChoice[];
  /** D7 : saison de référence des dates ajoutées. */
  season: SeasonBounds | null;
  /** Ticket 085 : champ affiché à la place du jour ou des dates (date unique du Nouvel appel). */
  dateField?: ReactNode;
};

export const SlotForm = ({
  values,
  errors,
  onChange,
  kindSwitch,
  groups,
  season,
  dateField,
}: Props) => {
  const setKind = (oneOff: boolean) =>
    onChange({ oneOff }, { weekday: undefined, dates: undefined });
  const addDate = () => {
    const next = withNewDate(values.dates, values.dateText, season);
    if ('error' in next) onChange({}, { dates: next.error });
    else onChange({ dates: next.dates, dateText: '' }, { dates: undefined });
  };
  const toggleGroup = (id: number) =>
    onChange(
      {
        groupIds: values.groupIds.includes(id)
          ? values.groupIds.filter((g) => g !== id)
          : [...values.groupIds, id],
      },
      { groupIds: undefined },
    );
  const text = (field: 'start' | 'duration' | 'place' | 'name', error: Field) => ({
    value: values[field],
    onChangeText: (v: string) => onChange({ [field]: v }, { [error]: undefined }),
    error: errors[error],
  });

  return (
    <>
      {kindSwitch && (
        <View style={styles.switch}>
          {[false, true].map((oneOff) => {
            const on = values.oneOff === oneOff;
            return (
              <Pressable
                key={String(oneOff)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setKind(oneOff)}
                style={[styles.segment, on && styles.segmentOn]}
              >
                <Text style={[styles.segmentText, on && styles.segmentTextOn]}>
                  {oneOff ? t.kindOneOff : t.kindWeekly}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {dateField ??
        (values.oneOff ? (
          <DateChips
            dates={values.dates}
            text={values.dateText}
            error={errors.dates}
            onChangeText={(dateText) => onChange({ dateText }, { dates: undefined })}
            onAdd={addDate}
            onRemove={(date) =>
              onChange({ dates: values.dates.filter((d) => d !== date) }, { dates: undefined })
            }
          />
        ) : (
          <View style={styles.field}>
            <FieldLabel label={t.weekday} />
            <View style={styles.chips}>
              {labels.weekdaysShort.map((short, i) => (
                <FilterChip
                  key={short}
                  label={short}
                  accessibilityLabel={labels.weekdays[i]}
                  selected={values.weekday === i + 1}
                  onPress={() => onChange({ weekday: i + 1 }, { weekday: undefined })}
                />
              ))}
            </View>
            {errors.weekday !== undefined && <FieldError error={errors.weekday} />}
          </View>
        ))}
      <View style={styles.pair}>
        <View style={styles.half}>
          <TextField
            label={t.start}
            mono
            format="time"
            placeholder={t.timePlaceholder}
            {...text('start', 'startTime')}
          />
        </View>
        <View style={styles.half}>
          <TextField
            label={t.duration}
            mono
            digits
            placeholder={t.durationPlaceholder}
            {...text('duration', 'durationMin')}
          />
        </View>
      </View>
      <View style={styles.field}>
        <FieldLabel label={t.groups} />
        <View style={styles.chips}>
          {groups.map((g) => (
            <FilterChip
              key={g.id}
              role="checkbox"
              label={g.archived ? t.archivedGroup(g.name) : g.name}
              selected={values.groupIds.includes(g.id)}
              onPress={() => toggleGroup(g.id)}
            />
          ))}
        </View>
        {errors.groupIds !== undefined && <FieldError error={errors.groupIds} />}
      </View>
      <TextField label={t.place} hint={t.optional} {...text('place', 'place')} />
      <TextField
        label={t.name}
        hint={t.optional}
        placeholder={t.namePlaceholder}
        {...text('name', 'name')}
      />
    </>
  );
};

const styles = StyleSheet.create({
  field: { marginVertical: theme.spacing * 1.5 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing,
    marginTop: theme.spacing * 1.5,
  },
  pair: { flexDirection: 'row', gap: theme.spacing * 2 },
  half: { flex: 1 },
  // Bascule de la maquette : deux segments égaux, le choisi en Encre, texte blanc demi-gras.
  switch: {
    flexDirection: 'row',
    marginVertical: theme.spacing * 1.5,
    borderWidth: 1.5,
    borderColor: theme.colors.quadrillage,
    borderRadius: theme.radii.champ,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    minHeight: theme.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing,
    backgroundColor: theme.colors.blanc,
  },
  segmentOn: { backgroundColor: theme.colors.encre },
  segmentText: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    color: theme.colors.texte,
    textAlign: 'center',
  },
  segmentTextOn: { fontFamily: theme.fonts.textSemi, color: theme.colors.blanc },
});
