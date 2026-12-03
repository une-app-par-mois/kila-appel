// Dates d'un créneau ponctuel (maquette « Créneau ponctuel », EX-33, ticket 050) : une pastille
// JJ/MM par date, triées, retirée par un appui ; « + date » ouvre un champ JJ/MM/AAAA (RM-04), puis
// ajoute la date tapée, comme la touche Entrée. Aucun sélecteur du système, aucune dépendance
// (ABS-07). L'erreur s'affiche sous le champ, ou sous les pastilles s'il est fermé (NF-06).
// Une date stockée s'affiche par `toDisplayDate` seulement (RM-04), « 27/12 » en est le début.
// Le champ met les « / » tout seul et ouvre le pavé numérique (`maskDate`, ticket 088),
// sans `maxLength` natif, qui couperait un collage avant le masque.
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { parseDisplayDate, toDisplayDate } from '@/domain/formats';
import { maskDate } from '@/domain/inputMasks';
import { SLOT_DATES_MAX } from '@/domain/slotRules';
import { FieldError, FieldLabel } from '@/ui/TextField';

const t = labels.slotForm;
export type SeasonBounds = { startDate: string; endDate: string };

/** Première date hors de la saison (bornes comprises), affichée JJ/MM/AAAA ; sinon `null`. */
export const outsideSeason = (dates: readonly string[], season: SeasonBounds | null) => {
  const date = season && dates.find((d) => d < season.startDate || d > season.endDate);
  return date ? toDisplayDate(date) : null;
};

/**
 * D7 (ticket 050) : la date tapée ajoutée aux dates (triées), ou l'erreur à afficher : format,
 * doublon, 60 au plus (Q14), hors de la saison de référence (date nommée).
 */
export const withNewDate = (
  dates: readonly string[],
  text: string,
  season: SeasonBounds | null,
): { dates: string[] } | { error: string } => {
  const iso = parseDisplayDate(text);
  if (iso === null) return { error: labels.errors.DATE_INVALID };
  if (dates.includes(iso)) return { error: labels.errors.DATE_DUPLICATE };
  if (dates.length >= SLOT_DATES_MAX) return { error: labels.errors.TOO_MANY_DATES };
  const outside = outsideSeason([iso], season);
  if (outside !== null) return { error: t.dateOutsideSeason(outside) };
  return { dates: [...dates, iso].sort() };
};

type Props = {
  dates: readonly string[];
  text: string;
  error?: string;
  onChangeText: (text: string) => void;
  /** Ajoute la date tapée (contrôlée par l'écran, `withNewDate`). */
  onAdd: () => void;
  onRemove: (date: string) => void;
};

export const DateChips = ({ dates, text, error, onChangeText, onAdd, onRemove }: Props) => {
  // Au repos, l'écran est celui de la maquette : le champ s'ouvre au premier « + date ».
  const [typing, setTyping] = useState(text !== '');
  const input = useRef<TextInputInstance>(null);
  // Revue du 050 : champ ouvert mais vide, « + date » ou Entrée remet seulement le curseur.
  const add = () => (text.trim() === '' ? input.current?.focus() : onAdd());
  return (
    <View style={styles.field}>
      <FieldLabel label={t.dates} />
      <View style={styles.chips}>
        {dates.map((date) => (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityLabel={t.removeDate(toDisplayDate(date))}
            onPress={() => onRemove(date)}
            style={[styles.chip, styles.dateChip]}
          >
            <Text style={[styles.text, styles.dateText]}>{toDisplayDate(date).slice(0, 5)}</Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={typing ? t.addDateConfirm : t.addDateOpen}
          onPress={() => (typing ? add() : setTyping(true))}
          style={styles.chip}
        >
          <Text style={styles.text}>{t.addDate}</Text>
        </Pressable>
      </View>
      {typing && (
        <TextInput
          ref={input}
          accessibilityLabel={t.dateField}
          value={text}
          onChangeText={(next) => onChangeText(maskDate(text, next))}
          keyboardType="number-pad"
          onSubmitEditing={add}
          submitBehavior="submit"
          autoFocus
          placeholder={t.datePlaceholder}
          placeholderTextColor={theme.colors.texteSecondaire}
          style={[styles.input, error !== undefined && styles.invalid]}
        />
      )}
      {error !== undefined && <FieldError error={error} />}
    </View>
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
  // Même pastille que FilterChip (maquette : « filtre ») ; une date ajoutée est « active ».
  chip: {
    minHeight: theme.minTouchTarget,
    minWidth: theme.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing * 3,
    borderWidth: 1.5,
    borderColor: theme.colors.quadrillage,
    borderRadius: 20,
    backgroundColor: theme.colors.blanc,
  },
  dateChip: { borderColor: theme.colors.encre },
  text: { fontFamily: theme.fonts.text, fontSize: 14, color: theme.colors.texte },
  dateText: { fontFamily: theme.fonts.digits, color: theme.colors.encre },
  // Même champ que TextField (charte §6), sans étiquette visible : la ligne « Dates » la porte.
  input: {
    minHeight: theme.minTouchTarget,
    marginTop: theme.spacing * 1.5,
    paddingHorizontal: theme.spacing * 3,
    paddingVertical: theme.spacing * 2.5,
    backgroundColor: theme.colors.blanc,
    borderWidth: 1.5,
    borderColor: theme.colors.quadrillage,
    borderRadius: theme.radii.champ,
    fontFamily: theme.fonts.digits,
    fontSize: 16,
    color: theme.colors.texte,
  },
  invalid: { borderColor: theme.colors.marge },
});
