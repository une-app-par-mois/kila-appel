// Rapport PDF (maquette « Rapport PDF », ticket 041, F-09, EX-32). « Période » (Saison, Ce mois,
// Dates… ; période reçue de l'onglet Statistiques), « Groupes », aperçu de la feuille avec les
// vraies données (synthèse de `useReportStats`, comme l'onglet), avertissement SEC-09 entier avant
// le bouton, jamais réduit, puis « Créer et partager le PDF » : production et partage au 040b.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { toDisplayDate } from '@/domain/formats';
import { maskDate } from '@/domain/inputMasks';
import {
  checkFields,
  choiceError,
  type Fields,
  type PeriodChoice,
  type PeriodKind,
  received as receivedParam,
  type StatsPeriod,
} from '@/domain/statsPeriod';
import { useFileLock } from '@/hooks/fileLock';
import { useReport } from '@/hooks/useReport';
import { type StatsContext, useReportStats } from '@/hooks/useStats';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ReportPreview } from '@/ui/ReportPreview';
import { Screen } from '@/ui/Screen';
import { Select } from '@/ui/Select';
import { choiceFromParams, type StatsPeriodParams } from '@/ui/statsPeriodParams';
import { TextField } from '@/ui/TextField';

/** Date reçue dans l'adresse, déjà passée par le masque du champ (089, RM-04) : une date illisible
 * (« 2026-02-30 ») s'affiche « 20/26/0230 », et la frappe suivante ne la mélange plus. */
const received = (iso: unknown) => maskDate('', receivedParam(iso));
const t = labels.reportScreen;
const csv = labels.attendanceExport;
const E = labels.errors;
/** « Tous les groupes » dans le choix (les identifiants commencent à 1). */
const ALL = 0;
/** Dates à corriger : choix invalide, que `useStats` ne lit pas (la vue précédente reste). */
const UNREAD: PeriodChoice = { kind: 'custom', from: '', to: '' };

/** Vrai si la période lue est celle du choix (le rapport ne part jamais sur un aperçu périmé). */
const reads = ({ season, period }: StatsContext, choice: PeriodChoice | null) => {
  if (choice === null) return true;
  // Dates libres : lues telles quelles, ou « Saison » aux mêmes dates (saison du jour, 046).
  if (choice.kind === 'custom') {
    return period.kind !== 'month' && period.from === choice.from && period.to === choice.to;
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
  // Dates déjà remplies (reçues ou saisies) : gardées quand on revient sur « Dates… ».
  const [fieldsSet, setFieldsSet] = useState(fromParams?.kind === 'custom');
  const [blurred, setBlurred] = useState({ from: paramsInvalid, to: paramsInvalid });
  const [groupId, setGroupId] = useState<number | null>(null);
  // Dates de l'écran (retapées, ou reprises de la période affichée) : égales à la saison du jour,
  // lues « Saison » ; celles reçues de l'onglet restent libres (décision du porteur, 2026-11-28).
  const [typed, setTyped] = useState(false);
  // « Dates… » choisi pendant une relecture : le choix lu reste demandé, les champs se remplissent
  // à la lecture fraîche (046).
  const [waiting, setWaiting] = useState<{ choice: PeriodChoice | null } | null>(null);
  // Lecture en échec pendant l'attente : attente levée, l'erreur reste jusqu'au prochain choix.
  const [waitFailed, setWaitFailed] = useState(false);
  const checked = kind === 'custom' ? checkFields(fields) : null;
  const errors = checked !== null && 'errors' in checked ? checked.errors : null;
  const choice: PeriodChoice | null =
    waiting !== null
      ? waiting.choice
      : kind === null || kind !== 'custom'
        ? kind && { kind }
        : checked !== null && 'choice' in checked
          ? checked.choice
          : UNREAD;
  const { stats, loadFailed, current, fresh } = useReportStats(choice, groupId, typed);
  const { generate, busy, failure, clearFailure } = useReport();
  // Désactivé pendant un export, une restauration, une purge ou Tout effacer.
  const locked = useFileLock() !== null;

  // Lecture réussie de la période et du groupe choisis, au jour actuel : aperçu affiché, gardé
  // pendant la relecture qui suit une modification ; le rapport ne part que sur une lecture à jour.
  const shown =
    errors === null &&
    waiting === null &&
    !loadFailed &&
    current &&
    stats !== null &&
    stats.groupId === groupId &&
    reads(stats, choice);
  const ready = shown && fresh;
  // Groupe supprimé : retour à « Tous les groupes ». Un groupe qui existe reste choisi, même
  // absent de la période (0 séance, état vide) : jamais de rapport élargi en silence.
  useEffect(() => {
    if (ready && groupId !== null && stats?.group === null) setGroupId(null);
  }, [ready, groupId, stats]);

  // Synthèse du groupe choisi, ou de tous les groupes ; rien tant que la lecture n'est pas prête.
  const scope = !shown ? null : groupId === null ? stats.overview : stats.group;
  const sessions = scope?.sessions ?? null;
  // Une relecture qui change le nombre de séances efface « vide » ou « trop long ».
  const lastSessions = useRef<number | null>(null);
  useEffect(() => {
    if (sessions === null) return;
    if (lastSessions.current !== null && lastSessions.current !== sessions) clearFailure();
    lastSessions.current = sessions;
  }, [sessions, clearFailure]);
  const empty = sessions === 0 || failure === 'empty';
  const tooLarge = failure === 'tooLarge';
  const failed = failure === 'failed';
  const custom = kind === 'custom';
  const disabled = busy || locked || !ready || empty || tooLarge;

  /** « Dates… » part de la période affichée, lue à jour ; ensuite les dates restent. */
  const fillFrom = useCallback((period: StatsPeriod) => {
    setFields({ from: toDisplayDate(period.from), to: toDisplayDate(period.to) });
    setBlurred({ from: false, to: false });
    setFieldsSet(true);
    setTyped(true);
  }, []);
  useEffect(() => {
    if (waiting === null) return;
    if (loadFailed) setWaitFailed(true);
    else if (fresh && stats !== null) fillFrom(stats.period);
    else return;
    setWaiting(null);
  }, [waiting, loadFailed, fresh, stats, fillFrom]);
  const choosePeriod = (value: PeriodKind) => {
    clearFailure();
    setWaiting(null);
    setWaitFailed(false);
    if (value === 'custom' && !fieldsSet) {
      if (fresh && stats) fillFrom(stats.period);
      else setWaiting({ choice });
    }
    setKind(value);
  };
  const edit = (field: keyof Fields) => (value: string) => {
    clearFailure();
    setWaiting(null);
    setWaitFailed(false);
    setFieldsSet(true);
    setTyped(true);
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
    if (ready && scope) void generate(stats.period, groupId);
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/stats'));

  // « Saison » seulement si une saison active est connue, comme les puces de l'onglet ; elle porte
  // le nom de la saison (maquette). Rien d'affiché avant la première lecture.
  const kinds: PeriodKind[] =
    stats?.season === null ? ['month', 'custom'] : ['season', 'month', 'custom'];
  const periodLabel = (k: PeriodKind) =>
    k === 'season' && stats?.season ? stats.season.name : labels.stats.periods[k];
  const shownKind =
    stats === null
      ? null
      : kind === 'season' && stats.season === null
        ? 'month'
        : (kind ?? stats.period.kind);
  // Groupes de la période, puis le groupe choisi s'il n'y est pas (archivé, autre saison).
  const listed = stats?.overview.groups ?? [];
  const kept = stats?.group;
  const groups =
    kept && !listed.some((g) => g.groupId === kept.groupId) ? [...listed, kept] : listed;
  const groupOptions = [
    { value: ALL, label: csv.allGroups },
    ...groups.map((g) => ({
      value: g.groupId,
      label: g.archived ? csv.archivedGroup(g.name) : g.name,
    })),
  ];

  return (
    <Screen
      title={t.title}
      onBack={back}
      error={loadFailed || waitFailed ? labels.common.loadFailed : undefined}
    >
      <Select
        label={t.period}
        value={shownKind}
        options={kinds.map((k) => ({ value: k, label: periodLabel(k) }))}
        placeholder={t.periodPending}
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
                format="date"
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
      {shown && scope && <ReportPreview period={stats.period} counts={scope.counts} />}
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
