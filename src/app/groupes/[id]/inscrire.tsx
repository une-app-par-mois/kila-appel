// Ajouter des membres à un groupe (maquette, EX-04) : membres courants pas encore inscrits, cases à
// cocher, date « À partir du » (aujourd'hui par défaut), « Inscrire N membres ». « Nouveau membre »
// crée un membre déjà inscrit à ce groupe, puis revient ici (décision du porteur du 2026-11-26).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { DataError } from '@/data/errors';
import {
  isIsoDate,
  parseDisplayDate,
  startInSeason,
  toDisplayDate,
  toIsoDate,
} from '@/domain/formats';
import { useGroup } from '@/hooks/useGroups';
import { useEnrollments } from '@/hooks/useMembers';
import { useSeasons } from '@/hooks/useSeasons';
import { Card } from '@/ui/Card';
import { DuoRow, SCREEN_SIDES } from '@/ui/DuoRow';
import { errorMessage } from '@/ui/errorMessage';
import { Icon } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';

const t = labels.enrollment;

export default function Enroll() {
  const router = useRouter();
  // `debut` : date de l'appel quand on vient d'un appel d'un groupe vide (ticket 012c) ; le
  // retour après l'inscription ramène alors à l'appel (pile de navigation).
  const { id: param, debut } = useLocalSearchParams<{ id: string; debut?: string }>();
  const id = param && /^\d+$/.test(param) ? Number(param) : 0;
  const today = toIsoDate(new Date());
  const { group, loaded, loadFailed } = useGroup(id);
  const [selected, setSelected] = useState<number[]>([]);
  const { seasons, loadFailed: seasonsFailed } = useSeasons();
  const active = seasons?.find((s) => s.isActive);
  // Saisie, sinon la date de l'appel, sinon aujourd'hui ramené dans la saison active (EX-04).
  const [typed, setDate] = useState<string | null>(null);
  const date =
    typed ?? toDisplayDate(debut && isIsoDate(debut) ? debut : startInSeason(today, active));
  // Candidats libres à la date saisie : l'inscription y est refusée sinon (chevauchement).
  const startDate = parseDisplayDate(date);
  const {
    candidates,
    loadFailed: candidatesFailed,
    enroll,
  } = useEnrollments(id, today, startDate ?? today);
  const [dateError, setDateError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);

  const toggle = (memberId: number) =>
    setSelected((ids) =>
      ids.includes(memberId) ? ids.filter((i) => i !== memberId) : [...ids, memberId],
    );

  const back = () => (router.canGoBack() ? router.back() : router.replace(`/groupes/${id}`));

  const save = async () => {
    if (startDate === null) {
      setDateError(labels.errors.DATE_INVALID);
      return;
    }
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      // Un membre décoché ou disparu entre-temps n'est pas inscrit.
      const ids = selected.filter((memberId) => candidates?.some((c) => c.id === memberId));
      if (ids.length === 0) throw new DataError('ALREADY_ENROLLED');
      await enroll(ids, startDate);
      back();
    } catch (e) {
      if ((e as { code?: string } | null)?.code === 'DATE_OUTSIDE_SEASON')
        setDateError(errorMessage(e));
      else setFormError(errorMessage(e));
      saving.current = false;
      setBusy(false);
    }
  };

  const count = selected.filter((memberId) => candidates?.some((c) => c.id === memberId)).length;
  const error =
    loadFailed || candidatesFailed || seasonsFailed
      ? labels.common.loadFailed
      : loaded && group === null
        ? labels.errors.NOT_FOUND
        : formError;
  return (
    <Screen title={group ? t.title(group.name) : labels.groups.title} onBack={back} error={error}>
      {group && candidates && seasons && (
        <>
          {candidates.length === 0 ? (
            <Text style={styles.text}>{t.noCandidate}</Text>
          ) : (
            <Card>
              {candidates.map((c) => {
                const checked = selected.includes(c.id);
                const name = labels.memberForm.fullName(c.firstName, c.lastName);
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="checkbox"
                    accessibilityLabel={name}
                    accessibilityState={{ checked }}
                    onPress={() => toggle(c.id)}
                    style={styles.row}
                  >
                    <Text style={[styles.name, checked && styles.checked]}>{name}</Text>
                    {checked && <Icon name="check" active />}
                  </Pressable>
                );
              })}
            </Card>
          )}
          <TextField
            label={t.startDate}
            mono
            format="date"
            value={date}
            onChangeText={(value) => {
              setDate(value);
              setDateError(undefined);
              setFormError(undefined);
            }}
            error={dateError}
          />
          <DuoRow
            testID="enroll-actions"
            fixed={SCREEN_SIDES}
            secondary={{
              label: t.newMember,
              onPress: () => {
                // Le nouveau membre n'a pas de champ de date : elle est vérifiée ici.
                if (startDate === null) setDateError(labels.errors.DATE_INVALID);
                else if (startInSeason(startDate, active) !== startDate)
                  setDateError(labels.errors.DATE_OUTSIDE_SEASON);
                else router.push(`/membres/nouveau?groupe=${id}&debut=${startDate}&retour=1`);
              },
            }}
            primary={{
              label: t.submit(count),
              // Mesuré au pluriel : la rangée garde sa forme pendant toute la sélection (091b).
              measure: t.submit(2),
              disabled: busy || count === 0,
              onPress: () => void save(),
            }}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: theme.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing * 2,
  },
  name: { fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texte },
  checked: { fontFamily: theme.fonts.textSemi, color: theme.colors.encre },
  text: { fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texte },
});
