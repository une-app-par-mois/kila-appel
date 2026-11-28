// Rapport PDF (maquette « Rapport PDF », ticket 041, F-09, EX-32). « Période » (Saison, Ce mois,
// Dates… ; période reçue de l'onglet Statistiques), « Groupes », aperçu de la feuille avec les
// vraies données (lues par `useStats`, sans requête de plus), avertissement SEC-09 entier avant le
// bouton, jamais réduit, puis « Créer et partager le PDF » : production et partage au 040b.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { isIsoDate, parseDisplayDate, toDisplayDate } from '@/domain/formats';
import {
  choiceError,
  type PeriodChoice,
  type PeriodKind,
  type StatsPeriod,
} from '@/domain/statsPeriod';
import type { InputErrorCode } from '@/domain/validation';
import { useFileLock } from '@/hooks/fileLock';
import { useReport } from '@/hooks/useReport';
import { type StatsContext, useStats } from '@/hooks/useStats';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ReportPreview } from '@/ui/ReportPreview';
import { Screen } from '@/ui/Screen';
import { Select } from '@/ui/Select';
import { choiceFromParams, type StatsPeriodParams } from '@/ui/statsPeriodParams';
import { TextField } from '@/ui/TextField';

const t = labels.reportScreen;
const csv = labels.attendanceExport;
const E = labels.errors;
/** « Tous les groupes » dans le choix (les identifiants commencent à 1). */
const ALL = 0;
/** Dates à corriger : choix invalide, que `useStats` ne lit pas (la vue précédente reste). */
const UNREAD: PeriodChoice = { kind: 'custom', from: '', to: '' };

type Fields = { from: string; to: string };
type DateErrors = { from?: InputErrorCode; to?: InputErrorCode };

/** Dates saisies (JJ/MM/AAAA) → choix libre, ou erreurs sous les champs (comme l'export CSV). */
const checkFields = ({ from, to }: Fields): { choice: PeriodChoice } | { errors: DateErrors } => {
  const start = parseDisplayDate(from);
  const end = parseDisplayDate(to);
  if (start === null || end === null) {
    return {
      errors: {
        from: start === null ? 'DATE_INVALID' : undefined,
        to: end === null ? 'DATE_INVALID' : undefined,
      },
    };
  }
  const choice: PeriodChoice = { kind: 'custom', from: start, to: end };
  const code = choiceError(choice);
  return code === null ? { choice } : { errors: { to: code } };
};

/** Date reçue (AAAA-MM-JJ) → champ ; illisible : telle quelle, pour que l'erreur s'affiche. */
const received = (iso: string | undefined) =>
  iso === undefined ? '' : isIsoDate(iso) ? toDisplayDate(iso) : iso;

/** Dates égales à la saison résolue : la saison est gardée (`seasonId`), sinon dates libres. */
const asSeason = (choice: PeriodChoice, season: StatsPeriod | null): PeriodChoice =>
  choice.kind === 'custom' && season?.from === choice.from && season.to === choice.to
    ? { kind: 'season' }
    : choice;

/** Vrai si la période lue est celle du choix (le rapport ne part jamais sur un aperçu périmé). */
const reads = ({ season, period }: StatsContext, choice: PeriodChoice | null) => {
  if (choice === null) return true;
  if (choice.kind === 'custom') {
    return period.kind === 'custom' && period.from === choice.from && period.to === choice.to;
  }
  // « Saison » sans saison active se lit « Ce mois » (file du porteur du 2026-11-27).
  if (choice.kind === 'season' && season === null) return period.kind === 'month';
  return period.kind === choice.kind;
};

export default function ReportScreen() {
  const router = useRouter();
  const { periode, du, au } = useLocalSearchParams<StatsPeriodParams>();
  const fromParams = choiceFromParams({ periode, du, au });
  // Dates de l'adresse invalides : reprises dans les champs, l'erreur s'affiche sous le champ.
  const paramsInvalid = choiceError(fromParams) !== null;
  // Choix de « Période » ; nul : période par défaut de l'onglet (saison active, sinon ce mois).
  const [kind, setKind] = useState<PeriodKind | null>(fromParams?.kind ?? null);
  const [fields, setFields] = useState<Fields>(() => ({ from: received(du), to: received(au) }));
  const [blurred, setBlurred] = useState({ from: paramsInvalid, to: paramsInvalid });
  const [groupId, setGroupId] = useState<number | null>(null);
  const season = useRef<StatsPeriod | null>(null);
  const checked = kind === 'custom' ? checkFields(fields) : null;
  const errors = checked !== null && 'errors' in checked ? checked.errors : null;
  const choice: PeriodChoice | null =
    kind === null || kind !== 'custom'
      ? kind && { kind }
      : checked !== null && 'choice' in checked
        ? asSeason(checked.choice, season.current)
        : UNREAD;
  const { stats, loadFailed } = useStats(choice);
  const { generate, busy, failure, clearFailure } = useReport();
  // Désactivé pendant un export, une restauration, une purge ou Tout effacer.
  const locked = useFileLock() !== null;

  useEffect(() => {
    if (stats?.period.kind === 'season') season.current = stats.period;
  }, [stats]);

  const ready = errors === null && stats !== null && reads(stats, choice);
  const groups = stats?.overview.groups ?? [];
  const group = groups.find((g) => g.groupId === groupId) ?? null;
  // Groupe supprimé : retour à « Tous les groupes » (un groupe sans séance reste choisi).
  useEffect(() => {
    if (ready && groupId !== null && group === null) setGroupId(null);
  }, [ready, groupId, group]);

  // Synthèse du groupe choisi, ou de tous les groupes.
  const scope = group ?? stats?.overview ?? null;
  const empty = (ready && scope?.sessions === 0) || failure === 'empty';
  const tooLarge = failure === 'tooLarge';
  const failed = failure === 'failed';
  const custom = kind === 'custom';
  const disabled = busy || locked || !ready || empty || tooLarge;

  const choosePeriod = (value: PeriodKind) => {
    clearFailure();
    // « Dates… » part de la période affichée ; les dates déjà saisies restent.
    if (value === 'custom' && kind !== 'custom' && stats) {
      setFields({ from: toDisplayDate(stats.period.from), to: toDisplayDate(stats.period.to) });
      setBlurred({ from: false, to: false });
    }
    setKind(value);
  };
  const edit = (field: keyof Fields) => (value: string) => {
    clearFailure();
    setFields((f) => ({ ...f, [field]: value }));
  };
  const chooseGroup = (value: number) => {
    clearFailure();
    setGroupId(value === ALL ? null : value);
  };
  /** Erreur affichée une fois la date entière, ou en quittant le champ. */
  const errorOf = (field: keyof Fields) => {
    const code = errors?.[field];
    const visible = blurred[field] || fields[field].length >= 10;
    return code !== undefined && visible ? E[code] : undefined;
  };
  const create = () => {
    if (ready && stats) void generate(stats.period, group?.groupId ?? null);
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/stats'));

  // « Saison » seulement si une saison active est connue, comme les puces de l'onglet.
  const kinds: PeriodKind[] =
    stats?.season === null ? ['month', 'custom'] : ['season', 'month', 'custom'];
  const shownKind =
    kind === 'season' && stats?.season === null ? 'month' : (kind ?? stats?.period.kind ?? null);
  const groupOptions = [
    { value: ALL, label: csv.allGroups },
    ...groups.map((g) => ({
      value: g.groupId,
      label: g.archived ? csv.archivedGroup(g.name) : g.name,
    })),
  ];

  return (
    <Screen title={t.title} onBack={back} error={loadFailed ? labels.common.loadFailed : undefined}>
      <Select
        label={t.period}
        value={shownKind}
        options={kinds.map((k) => ({ value: k, label: labels.stats.periods[k] }))}
        placeholder={labels.stats.periods.season}
        onChange={choosePeriod}
      />
      {custom && (
        <View style={styles.dates}>
          {(['from', 'to'] as const).map((field) => (
            <View key={field} style={styles.date}>
              <TextField
                label={csv[field]}
                value={fields[field]}
                onChangeText={edit(field)}
                onBlur={() => setBlurred((b) => ({ ...b, [field]: true }))}
                placeholder={csv.placeholder}
                error={errorOf(field)}
                mono
              />
            </View>
          ))}
        </View>
      )}
      <Select
        label={t.groups}
        value={groupId ?? ALL}
        options={groupOptions}
        placeholder={csv.allGroups}
        onChange={chooseGroup}
      />
      {stats && scope && errors === null && (
        <ReportPreview period={stats.period} counts={scope.counts} />
      )}
      <Card warning testID="report-warning">
        <Text style={styles.text}>
          {t.warningBefore}
          <Text style={styles.strong}>{t.warningStrong}</Text>
          {t.warningAfter}
        </Text>
      </Card>
      {empty && (
        <Card testID="report-empty">
          <Text style={styles.text}>{t.empty}</Text>
        </Card>
      )}
      {tooLarge && <Text style={styles.error}>{t.tooLarge}</Text>}
      <Button label={busy ? t.creating : t.create} onPress={create} disabled={disabled} />
      {failed && <Text style={styles.error}>{t.failed}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Côte à côte, l'un sous l'autre quand le texte est agrandi.
  dates: { flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.spacing * 3 },
  date: { flexGrow: 1, flexBasis: 140 },
  text: { fontFamily: theme.fonts.text, fontSize: 15, color: theme.colors.texte },
  strong: { fontFamily: theme.fonts.title },
  error: {
    fontFamily: theme.fonts.text,
    fontSize: 15,
    color: theme.colors.marge,
    marginVertical: theme.spacing * 2,
  },
});
