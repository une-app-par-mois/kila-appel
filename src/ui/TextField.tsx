// Champ de saisie (charte §6, maquettes) : étiquette au-dessus, fond blanc, rayon 12 ;
// erreur sous le champ, bordure Marge, annoncée au lecteur d'écran (NF-06, CONV-15).
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '@/config/theme';
import { maskDate, maskTime } from '@/domain/inputMasks';

/**
 * Masque d'un champ de date ou d'heure (ticket 088), qui borne seul la longueur : un `maxLength`
 * natif couperait un collage avant le masque.
 */
const FORMATS = { date: maskDate, time: maskTime } as const;

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  placeholder?: string;
  /** Chiffres en Plex Mono (dates, heures). */
  mono?: boolean;
  /** Indication après l'étiquette, en Texte secondaire (« facultative »). */
  hint?: string;
  /** En quittant le champ (enregistrement automatique de la fiche d'un membre). */
  onBlur?: () => void;
  /** Étiquette lue par le lecteur d'écran seulement (champ de recherche de la maquette). */
  labelHidden?: boolean;
  /** Clavier téléphonique (contact d'urgence). */
  phone?: boolean;
  /** Clavier ouvert dès l'arrivée (recherche d'un contact d'urgence, EX-06). */
  autoFocus?: boolean;
  /** Plusieurs lignes (commentaire de la séance, EX-13). */
  multiline?: boolean;
  /** Faux pendant et après un enregistrement (rien ne change plus). */
  editable?: boolean;
  /** Mot à taper (« EFFACER », ticket 015f) : clavier en majuscules, sans correction automatique. */
  capitals?: boolean;
  /** Date (« JJ/MM/AAAA ») ou heure (« HH:MM ») : séparateurs ajoutés, pavé numérique (088). */
  format?: keyof typeof FORMATS;
  /** Nombre sans mise en forme (durée en minutes, ticket 090) : pavé numérique. */
  digits?: boolean;
};

export const TextField = ({
  label,
  value,
  onChangeText,
  error,
  placeholder,
  mono = false,
  hint,
  onBlur,
  labelHidden = false,
  phone = false,
  autoFocus = false,
  multiline = false,
  editable = true,
  capitals = false,
  format,
  digits = false,
}: Props) => (
  <View style={styles.field}>
    {!labelHidden && <FieldLabel label={label} hint={hint} />}
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={format ? (text) => onChangeText(FORMATS[format](value, text)) : onChangeText}
      onBlur={onBlur}
      keyboardType={format || digits ? 'number-pad' : phone ? 'phone-pad' : 'default'}
      autoFocus={autoFocus}
      multiline={multiline}
      editable={editable}
      {...(capitals && {
        autoCapitalize: 'characters' as const,
        autoCorrect: false,
        spellCheck: false,
        autoComplete: 'off' as const,
      })}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.texteSecondaire}
      style={[
        styles.input,
        mono && styles.mono,
        multiline && styles.multiline,
        error !== undefined && styles.invalid,
      ]}
    />
    {error !== undefined && <FieldError error={error} />}
  </View>
);

/** Erreur sous un champ, annoncée au lecteur d'écran (aussi sous un choix de jour). */
export const FieldError = ({ error }: { error: string }) => (
  <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
    {error}
  </Text>
);

/** Étiquette d'un champ, suivie d'une indication facultative (« facultative »). */
export const FieldLabel = ({ label, hint }: { label: string; hint?: string }) => (
  <View style={styles.labelRow}>
    <Text style={styles.label}>{label}</Text>
    {hint !== undefined && <Text style={[styles.label, styles.hint]}>{hint}</Text>}
  </View>
);

const styles = StyleSheet.create({
  field: { marginVertical: theme.spacing * 1.5 },
  label: { fontFamily: theme.fonts.textSemi, fontSize: 14, color: theme.colors.texteSecondaire },
  labelRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.spacing },
  hint: { fontFamily: theme.fonts.text, fontStyle: 'italic' },
  multiline: { minHeight: theme.minTouchTarget * 2, textAlignVertical: 'top' },
  input: {
    minHeight: theme.minTouchTarget,
    marginTop: theme.spacing * 1.5,
    paddingHorizontal: theme.spacing * 3,
    paddingVertical: theme.spacing * 2.5,
    backgroundColor: theme.colors.blanc,
    borderWidth: 1.5,
    borderColor: theme.colors.quadrillage,
    borderRadius: theme.radii.champ,
    fontFamily: theme.fonts.text,
    fontSize: 16,
    color: theme.colors.texte,
  },
  mono: { fontFamily: theme.fonts.digits },
  invalid: { borderColor: theme.colors.marge },
  error: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.marge,
    marginTop: theme.spacing,
  },
});
