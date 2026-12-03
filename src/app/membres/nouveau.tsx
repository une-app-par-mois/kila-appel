// Nouveau membre (maquette, EX-03) : nom et prénom obligatoires, date de naissance et groupe
// facultatifs (et dits tels) ; inscrit au groupe choisi à partir d'aujourd'hui. Puis sa fiche.
// Depuis l'ajout à un groupe : ce groupe et la date choisie là-bas, puis retour (2026-11-26).
// Depuis l'appel (`appel=1`, maquette, EX-12) : le groupe de l'appel, sans choix, inscrit à la date
// de la séance (décision du porteur du 2026-11-27), puis retour à l'appel. Appel à plusieurs groupes
// (`groupes=<id>,<id>`, Q8, ticket 052d) : pastilles des groupes reçus encore proposables, dans
// l'ordre des sections, aucune choisie d'avance ; un seul proposable : écran à un groupe.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { sortGroups } from '@/domain/attendance';
import {
  isIsoDate,
  parseDisplayDate,
  startInSeason,
  toDisplayDate,
  toIsoDate,
} from '@/domain/formats';
import { ROLL_CALL_GROUPS_MAX } from '@/domain/validation';
import { useGroups } from '@/hooks/useGroups';
import { useMemberCreation } from '@/hooks/useMembers';
import { useSeasons } from '@/hooks/useSeasons';
import { Button } from '@/ui/Button';
import { errorMessage, memberNameError } from '@/ui/errorMessage';
import { FilterChip } from '@/ui/FilterChip';
import { Screen } from '@/ui/Screen';
import { Select } from '@/ui/Select';
import { FieldLabel, TextField } from '@/ui/TextField';

const t = labels.memberForm;
type Field = 'firstName' | 'lastName' | 'birthDate';

/**
 * Groupes reçus de l'appel (`groupes`) : identifiants séparés par des virgules, au plus autant que
 * l'appel en écrit ; `null` sans le paramètre, liste vide s'il est invalide (rien de proposable).
 */
const offeredIds = (text: string | undefined): number[] | null => {
  if (text === undefined) return null;
  // Un paramètre répété arrive en tableau : invalide.
  if (typeof text !== 'string') return [];
  const ids = /^\d+(,\d+)*$/.test(text) ? text.split(',').map(Number) : [];
  return ids.length > ROLL_CALL_GROUPS_MAX ? [] : ids;
};

/** Erreurs de saisie par champ, avant d'écrire (le dépôt valide de nouveau). */
const checkInput = (firstName: string, lastName: string, birth: string) => {
  const errors: Partial<Record<Field, string>> = {};
  const first = memberNameError(firstName);
  const last = memberNameError(lastName);
  if (first !== undefined) errors.firstName = first;
  if (last !== undefined) errors.lastName = last;
  if (birth.trim() !== '' && parseDisplayDate(birth) === null)
    errors.birthDate = labels.errors.DATE_INVALID;
  return errors;
};

export default function NewMember() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    groupe?: string;
    groupes?: string;
    debut?: string;
    retour?: string;
    appel?: string;
  }>();
  const fromRollCall = params.appel === '1';
  const presetGroup = params.groupe && /^\d+$/.test(params.groupe) ? Number(params.groupe) : null;
  const today = toIsoDate(new Date());
  const { seasons } = useSeasons();
  const active = seasons?.find((s) => s.isActive);
  // Date reçue de l'écran d'ajout, sinon aujourd'hui ramené dans la saison (EX-04).
  const startDate =
    params.debut && isIsoDate(params.debut) ? params.debut : startInSeason(today, active);
  const { groups } = useGroups(active?.id ?? null);
  const create = useMemberCreation(today);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birth, setBirth] = useState('');
  // À choisir parmi `groupes` : `groupe` est ignoré, rien n'est choisi d'avance (Q8).
  const [chosen, setGroupId] = useState(params.groupes === undefined ? presetGroup : null);
  // Groupes de l'appel encore proposables : reçus, actifs, de la saison active (Q8).
  const offered = fromRollCall ? offeredIds(params.groupes) : null;
  const proposable = offered && groups && sortGroups(groups.filter((g) => offered.includes(g.id)));
  // Pastilles ou non, fixé au premier chargement ; sans pastille, le seul groupe proposable est
  // figé aussi : un groupe archivé ou désarchivé ensuite n'en fait jamais prendre un autre d'office.
  const [picking, setPicking] = useState<boolean | null>(null);
  if (picking === null && proposable) {
    setPicking(proposable.length > 1);
    if (proposable.length === 1) setGroupId(proposable[0]?.id ?? null);
  }
  // Un groupe qui n'est plus proposé (archivé, autre saison) n'est ni affiché ni utilisé.
  const groupId = (proposable ?? groups)?.some((g) => g.id === chosen) ? chosen : null;
  const missing = groups !== null && (picking ? proposable?.length === 0 : groupId === null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | undefined>();
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);

  const edit = (field: Field, set: (value: string) => void) => (value: string) => {
    set(value);
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError(undefined);
  };

  const save = async () => {
    const found = checkInput(firstName, lastName, birth);
    setErrors(found);
    if (Object.keys(found).length > 0 || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const birthDate = birth.trim() === '' ? null : parseDisplayDate(birth);
      const id = await create({ firstName, lastName, birthDate }, groupId, startDate);
      if (params.retour === '1' && router.canGoBack()) router.back();
      else router.replace(`/membres/${id}`);
    } catch (e) {
      const message = errorMessage(e);
      if ((e as { code?: string } | null)?.code === 'DATE_IN_FUTURE')
        setErrors({ birthDate: message });
      else setFormError(message);
      saving.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      title={t.createTitle}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/membres'))}
      error={fromRollCall && missing ? labels.errors.NOT_FOUND : formError}
    >
      <TextField
        label={t.firstName}
        value={firstName}
        onChangeText={edit('firstName', setFirstName)}
        error={errors.firstName}
      />
      <TextField
        label={t.lastName}
        value={lastName}
        onChangeText={edit('lastName', setLastName)}
        error={errors.lastName}
      />
      <TextField
        label={t.birthDate}
        hint={t.optionalFeminine}
        placeholder={t.datePlaceholder}
        mono
        format="date"
        value={birth}
        onChangeText={edit('birthDate', setBirth)}
        error={errors.birthDate}
      />
      {fromRollCall ? (
        <>
          {picking && proposable && proposable.length > 0 && (
            <View style={styles.field}>
              <FieldLabel label={t.group} />
              <View style={styles.chips}>
                {proposable.map((g) => (
                  <FilterChip
                    key={g.id}
                    label={g.name}
                    selected={g.id === groupId}
                    onPress={() => {
                      if (busy) return;
                      setGroupId(g.id);
                      setFormError(undefined);
                    }}
                  />
                ))}
              </View>
            </View>
          )}
          {groupId !== null && (
            <Text style={styles.note}>
              {t.rollCallNote(
                groups?.find((g) => g.id === groupId)?.name ?? '',
                startDate === today ? null : toDisplayDate(startDate),
              )}
            </Text>
          )}
        </>
      ) : (
        <Select
          label={t.group}
          hint={t.optionalMasculine}
          value={groupId}
          placeholder={t.noGroup}
          options={[
            { value: null, label: t.noGroup },
            ...(groups ?? []).map((g) => ({ value: g.id as number | null, label: g.name })),
          ]}
          onChange={setGroupId}
        />
      )}
      <Button
        label={fromRollCall ? t.rollCallCreate : t.create}
        disabled={busy || (fromRollCall && groupId === null)}
        onPress={() => void save()}
      />
      {!fromRollCall && <Text style={styles.note}>{t.contactsLater}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { marginVertical: theme.spacing * 1.5 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing,
    marginTop: theme.spacing * 1.5,
  },
  note: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
