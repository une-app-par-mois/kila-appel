// Texte complet d'une licence (EX-42). L'adresse porte la position dans le registre, vérifiée :
// « <n> » pour l'appli, « android-<n> » pour une bibliothèque Android (ticket 097), dont la NOTICE
// s'affiche sous la licence quand l'archive en livre une.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import registry from '@/config/licences.json';
import natives from '@/config/licences-natives.json';
import { theme } from '@/config/theme';
import { Card } from '@/ui/Card';
import { Screen, Section } from '@/ui/Screen';

const t = labels.licences;
const nativeTexts: Record<string, string> = natives.licences;

type Shown = { name: string; subtitle: string; text: string; notice?: string };

/** Chiffres seulement : « 0x1 », « 1e1 », « 1 » avec espace ou vide ne désignent rien. */
const position = (param: string | undefined) =>
  param !== undefined && /^\d+$/.test(param) ? Number(param) : undefined;

/** Ce qu'affiche un paramètre d'adresse, ou undefined s'il ne désigne aucune entrée. */
const shownAt = (param: string | undefined): Shown | undefined => {
  if (param?.startsWith('android-')) {
    const at = position(param.slice('android-'.length));
    const library = at === undefined ? undefined : natives.libraries[at];
    if (!library) return undefined;
    return {
      name: library.name,
      subtitle: t.nativeDetailSubtitle(library),
      text: nativeTexts[library.license] ?? t.missingText(library.license, library.holder),
      notice: library.notice,
    };
  }
  const at = position(param);
  const entry = at === undefined ? undefined : registry[at];
  if (!entry) return undefined;
  return {
    name: entry.name,
    subtitle: t.detailSubtitle(entry),
    text: entry.text ?? t.missingText(entry.license, 'author' in entry ? entry.author : undefined),
  };
};

export default function Licence() {
  const router = useRouter();
  const shown = shownAt(useLocalSearchParams<{ index: string }>().index);
  return (
    <Screen
      title={shown?.name ?? t.title}
      subtitle={shown && <Text style={styles.subtitle}>{shown.subtitle}</Text>}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/licences'))}
      error={shown ? undefined : labels.errors.NOT_FOUND}
    >
      {shown && (
        <Card>
          <Text style={styles.text}>{shown.text}</Text>
        </Card>
      )}
      {shown?.notice && (
        <>
          <Section title={t.notice} />
          <Card>
            <Text style={styles.text}>{shown.notice}</Text>
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontFamily: theme.fonts.text, fontSize: 14, color: theme.colors.texteSecondaire },
  text: { fontFamily: theme.fonts.text, fontSize: 14, color: theme.colors.texte },
});
