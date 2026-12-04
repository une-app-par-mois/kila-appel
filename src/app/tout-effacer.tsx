// Tout effacer (maquette « Tout effacer », ticket 015f, EX-23, SEC-10, SEC-11, ABS-05 ; zone
// sensible). Double confirmation (réponse du porteur du 2026-11-27) : la ligne « Tout effacer » de
// Paramètres qui ouvre cet écran (seule entrée depuis le ticket 084), puis le mot EFFACER et le
// bouton rouge, sans boîte en plus. « Garder » et le retour ramènent à Paramètres. L'effacement
// prend le verrou commun, vide la base ouverte, les copies du cache puis les relances (ticket
// 028c) ; ensuite Bienvenue, qui
// recrée la saison comme à une installation neuve. Pendant l'effacement, l'écran ne peut pas être
// quitté (bouton, geste ou retour du système), comme l'écran Restauration. « Garder » et « Tout
// effacer » : un tiers et deux tiers, deux moitiés, puis l'un sous l'autre (`DuoRow`, ticket 091a).
// Ticket 111i (EX-23) : la phrase des anciennes données, en troisième paragraphe, si un fichier de
// l'ancienne version existe (ou si on ne sait pas) ; le bouton n'attend pas ce test. Un échec des
// fichiers hérités dit « Réessayez » : ils ont pu être effacés en partie.
import { usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { expoLegacyFilesPresent } from '@/data/legacy/expoLegacyFiles';
import { clearCacheCopies } from '@/hooks/cacheCopies';
import { useFileLock } from '@/hooks/fileLock';
import { eraseLegacyLocked } from '@/hooks/startupUpgrade';
import {
  clearAllReminders,
  type EraseAllDeps,
  type EraseOutcome,
  useEraseAll,
} from '@/hooks/useErase';
import { Card } from '@/ui/Card';
import { DuoRow, SCREEN_SIDES } from '@/ui/DuoRow';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';

const t = labels.eraseAll;

/**
 * SEC-10 : les trois dossiers du cache, vidés ensemble ; refusé si l'un d'eux a échoué. SEC-11 :
 * relances annulées et retirées. 111i : fichiers de l'ancienne version, sous le verrou de la reprise.
 */
const deps: EraseAllDeps = {
  clearCopies: async () => {
    if (!(await clearCacheCopies())) throw new Error('copies');
  },
  clearReminders: clearAllReminders,
  eraseLegacy: eraseLegacyLocked,
  legacyPresent: expoLegacyFilesPresent,
};

/** Le mot tapé, majuscules et espaces autour ignorés (réponse du porteur du 2026-11-27). */
const matches = (typed: string) => typed.trim().toUpperCase() === t.word;

export default function EraseAll() {
  const router = useRouter();
  const { erasing, legacy, eraseNow } = useEraseAll(deps);
  const locked = useFileLock() !== null;
  const [typed, setTyped] = useState('');
  const [failed, setFailed] = useState<Exclude<EraseOutcome, 'done'> | null>(null);
  const [done, setDone] = useState(false);
  // Un seul effacement par appui, même avant que l'écran ne se redessine.
  const started = useRef(false);
  // Retour du système et geste bloqués pendant l'effacement.
  usePreventRemove(erasing);
  const busy = erasing || done;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/parametres'));

  // Bienvenue sans retour possible vers cet écran, une fois le blocage du retour levé.
  useEffect(() => {
    if (!done) return;
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  }, [done, router]);

  const confirm = async () => {
    if (started.current) return;
    started.current = true;
    setFailed(null);
    const outcome = await eraseNow();
    started.current = false;
    if (outcome === 'done') setDone(true);
    else setFailed(outcome);
  };

  return (
    <Screen title={t.title} onBack={busy ? undefined : back}>
      <Card warning>
        <Text style={styles.text}>
          {t.warningBefore}
          <Text style={styles.strong}>{t.warningStrong}</Text>
          {t.warningAfter}
        </Text>
        <Text style={styles.note}>{t.warningNote}</Text>
        {legacy && <Text style={[styles.text, styles.after]}>{t.legacyNote}</Text>}
      </Card>
      <TextField
        label={t.field}
        value={typed}
        onChangeText={setTyped}
        placeholder={t.word}
        mono
        capitals
        editable={!busy}
      />
      <DuoRow
        testID="erase-all-actions"
        fixed={SCREEN_SIDES}
        marginTop={theme.spacing * 2}
        secondary={{ label: t.cancel, onPress: back, disabled: busy }}
        primary={{
          label: t.confirm,
          variant: 'destructive',
          onPress: () => void confirm(),
          disabled: busy || locked || !matches(typed),
        }}
      />
      {failed !== null && (
        <Text style={styles.error}>{failed === 'failed' ? t.failed : t.legacyFailed}</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: theme.fonts.text, fontSize: 15, color: theme.colors.texte },
  strong: { fontFamily: theme.fonts.title },
  after: { marginTop: theme.spacing * 2 },
  note: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
  error: {
    fontFamily: theme.fonts.text,
    fontSize: 15,
    color: theme.colors.marge,
    marginTop: theme.spacing * 2,
  },
});
