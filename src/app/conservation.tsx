// Conservation (maquette « Conservation », tickets 015b et 084, EX-24, SEC-11, ABS-05 ; zone
// sensible) : page à part depuis le jalon 5b (décision du porteur du 2026-12-03), même contenu que
// l'ancienne section de Sauvegarde. « Garder les [3 ▾] dernières saisons », ou « Garder la [1 ▾]
// dernière saison » pour 1 (ticket 020), lue en entier par le seul bouton ; saisons au-delà, purge
// après une confirmation chiffrée. Verrou commun (`useFileLock`) : la purge et le choix de la durée
// sont désactivés pendant un export, une restauration ou un effacement, et inversement.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { labels, type PurgeCounts } from '@/config/libelles';
import { theme } from '@/config/theme';
import { log } from '@/data/log';
import { useFileLock } from '@/hooks/fileLock';
import { useErase } from '@/hooks/useErase';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { Icon } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { ChoiceList } from '@/ui/Select';

const k = labels.retention;
const p = labels.purge;
const RETENTION_CHOICES = [1, 2, 3].map((n) => ({ value: n, label: k.choice(n) }));

/** Confirmation ouverte : saisons visées, et ce que la purge effacera. */
type Pending = { ids: number[]; names: string[]; counts: PurgeCounts };

/** EX-24 : durée de conservation, saisons au-delà, purge confirmée (sans purge automatique). */
const RetentionCard = ({ locked }: { locked: boolean }) => {
  const { retention, candidates, loadFailed, purging, setRetention, impact, purgeNow } = useErase();
  const [choosing, setChoosing] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (retention === null || candidates === null) {
    return loadFailed ? <Text style={styles.error}>{labels.common.loadFailed}</Text> : null;
  }
  const names = candidates.map((season) => season.name);
  const choose = async (n: number) => {
    setError((await setRetention(n)) ? null : k.saveFailed);
  };
  const ask = async () => {
    setError(null);
    const ids = candidates.map((season) => season.id);
    try {
      setPending({ ids, names, counts: await impact(ids) });
    } catch {
      log('PURGE_IMPACT_FAILED');
      setError(p.failed);
    }
  };
  const confirm = async () => {
    const target = pending;
    if (target === null) return;
    const done = await purgeNow(target.ids);
    // Après la purge, la confirmation se ferme sur la page rechargée (ticket 084 : Conservation).
    setPending(null);
    if (!done) setError(p.failed);
  };
  return (
    <Card>
      <View style={styles.keep}>
        <Text style={styles.keepText} importantForAccessibility="no" accessibilityElementsHidden>
          {k.keepBefore(retention)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={k.accessibility(retention)}
          onPress={() => setChoosing(true)}
          disabled={locked}
          style={styles.choice}
        >
          <Text style={styles.choiceValue}>{retention}</Text>
          <Icon name="choices" />
        </Pressable>
        <Text style={styles.keepText} importantForAccessibility="no" accessibilityElementsHidden>
          {k.keepAfter(retention)}
        </Text>
      </View>
      <Text style={styles.note}>{names.length === 0 ? k.none : k.over(names)}</Text>
      {names.length > 0 && (
        <View style={styles.action}>
          <Button
            label={k.purge(names)}
            variant="secondary"
            onPress={() => void ask()}
            disabled={locked}
          />
        </View>
      )}
      {error !== null && <Text style={styles.error}>{error}</Text>}
      <ChoiceList
        visible={choosing}
        title={k.choiceTitle}
        value={retention}
        options={RETENTION_CHOICES}
        onChange={(n) => void choose(n)}
        onClose={() => setChoosing(false)}
      />
      <ConfirmDialog
        visible={pending !== null}
        title={p.title(pending?.names ?? [])}
        message={
          pending === null ? null : (
            <>
              {p.messageBefore}
              <Text style={styles.strong}>{p.messageStrong}</Text>
              {p.messageAfter(pending.names, pending.counts)}
            </>
          )
        }
        note={pending === null ? undefined : p.note(pending.counts)}
        cancelLabel={p.cancel}
        confirmLabel={p.confirm}
        onConfirm={() => void confirm()}
        onCancel={() => setPending(null)}
        busy={purging}
        // Verrou commun : seul « Purger » est grisé pendant un export, une restauration ou un
        // effacement ; « Garder » et le retour restent actifs (décision du porteur du 2026-12-03).
        confirmDisabled={locked}
      />
    </Card>
  );
};

export default function Retention() {
  const router = useRouter();
  const locked = useFileLock() !== null;
  return (
    <Screen
      title={k.section}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/parametres'))}
    >
      <RetentionCard locked={locked} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  keep: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: theme.spacing * 2 },
  choice: {
    minHeight: theme.minTouchTarget,
    paddingHorizontal: theme.spacing * 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing,
    backgroundColor: theme.colors.blanc,
    borderWidth: 1.5,
    borderColor: theme.colors.quadrillage,
    borderRadius: theme.radii.champ,
  },
  keepText: { fontFamily: theme.fonts.text, fontSize: 15, color: theme.colors.texte },
  choiceValue: { fontFamily: theme.fonts.digits, fontSize: 16, color: theme.colors.texte },
  action: { marginTop: theme.spacing * 2 },
  strong: { fontFamily: theme.fonts.title },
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
