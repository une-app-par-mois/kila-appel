// Historique (maquette Historique, EX-16, EX-17, ticket 013) : séances enregistrées et appels
// manquants mêlés, la plus récente en haut ; filtres Groupe et Période (30 derniers jours, saison
// active, toutes les saisons : décision du porteur du 2026-11-27). Un appel manquant ouvre son
// appel, une séance son détail. Séances annulées ou non planifiées (ticket 057, EX-38) : « Annulée »
// écrit en gris, sans motif (Q7), ouvrent « Rétablir la séance ». Groupes joints (Q17). « Annuler »
// sur un appel manquant (057b, EX-38, Q5), comme l'accueil, sauf sur celui de l'appel en cours.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { toDisplayDate } from '@/domain/formats';
import type { HistoryPeriod } from '@/domain/history';
import { weekdayOfDate } from '@/domain/occurrences';
import { type HistoryRow, useHistory } from '@/hooks/useHistory';
import { useLocalNow } from '@/hooks/useLocalNow';
import { useRollCallStart } from '@/hooks/useRollCall';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { FilterChip } from '@/ui/FilterChip';
import { ListRow } from '@/ui/ListRow';
import { dayParts } from '@/ui/MissingCalls';
import { Screen } from '@/ui/Screen';
import { ChoiceList } from '@/ui/Select';

const h = labels.history;
const PERIODS: HistoryPeriod[] = ['last30Days', 'season', 'allSeasons'];

/** « Lun. 24/11 » (maquette). */
const dayOf = (date: string) =>
  h.day(labels.weekdaysAbbr[weekdayOfDate(date) - 1] ?? '', toDisplayDate(date).slice(0, 5));

/** Clé, textes et marques d'une ligne selon sa sorte (maquette Historique). */
const rowView = (row: HistoryRow) => {
  if (row.kind === 'missing')
    return {
      key: `m${row.slotId}|${row.date}`,
      title: h.missingRow(row.sessionName),
      subtitle: h.missingWhen(dayOf(row.date), row.startTime),
      dot: true,
      chevron: false,
    };
  const name = row.sessionName ?? h.removedGroup;
  if (row.kind === 'session')
    return {
      key: `s${row.id}`,
      title: name,
      subtitle: h.sessionWhen(dayOf(row.date), row.present, row.total),
    };
  const state = h.closedStates[row.state];
  return {
    key: `c${row.id}`,
    title: h.closedRow(state, name),
    subtitle: dayOf(row.date),
    prefix: state,
  };
};

export default function HistoryScreen() {
  const router = useRouter();
  const now = useLocalNow();
  const [groupId, setGroupId] = useState<number | null>(null);
  const [period, setPeriod] = useState<HistoryPeriod>('last30Days');
  const [choosing, setChoosing] = useState<'group' | 'period' | null>(null);
  const { history, rows, loadFailed } = useHistory(now, { groupId, period });
  // « Faire l'appel » de l'état vide mène où mène l'onglet « Nouvel appel ».
  // EX-14 (057b, porteur 2026-12-01) : de l'appel en cours, son créneau et sa date seuls, lus une
  // fois, pour cacher « Annuler » sur sa ligne. Rien avant la lecture ; en échec, le refus du dépôt
  // reste le garde-fou.
  const { route: newRollCall, inProgress, inProgressKnown } = useRollCallStart(now);
  const canCancel = (row: HistoryRow & { kind: 'missing' }) =>
    inProgressKnown && !(inProgress?.slotId === row.slotId && inProgress.date === row.date);

  // Un groupe choisi qui n'est plus proposé (groupe supprimé ailleurs) : retour à tous.
  const groupGone =
    history !== null && groupId !== null && !history.groups[period].some((g) => g.id === groupId);
  useEffect(() => {
    if (groupGone) setGroupId(null);
  }, [groupGone]);

  const groupChoices = [
    { value: null as number | null, label: h.allGroups },
    ...(history?.groups[period] ?? []).map((g) => ({
      value: g.id as number | null,
      label: g.activeSeason ? g.name : h.groupOfSeason(g.name, g.seasonName),
    })),
  ];
  const groupLabel = groupChoices.find((c) => c.value === groupId)?.label ?? h.allGroups;

  // Autre période : un groupe qui n'y est pas proposé redevient « Tous les groupes » dans le même
  // rendu (ni lecture de trop, ni « Aucun appel pour ces filtres » de passage).
  const choosePeriod = (next: HistoryPeriod) => {
    setPeriod(next);
    if (groupId !== null && !history?.groups[next].some((g) => g.id === groupId)) setGroupId(null);
  };

  const open = (row: HistoryRow) =>
    row.kind === 'missing'
      ? router.push({ pathname: '/appel', params: { creneau: row.slotId, date: row.date } })
      : router.push({ pathname: '/seances/[id]', params: { id: row.id } });

  // Appel manquant : toujours un contenu à droite (bouton ou espace vide), pour que la zone d'appui
  // ne soit pas recréée quand « Annuler » apparaît (focus du lecteur d'écran, NF-06).
  const cancelButton = (row: HistoryRow) => {
    if (row.kind !== 'missing') return undefined;
    return canCancel(row) ? (
      <Button
        label={labels.home.cancel}
        variant="compact"
        accessibilityLabel={labels.home.cancelRow(
          row.sessionName,
          ...dayParts(row.date),
          row.startTime,
        )}
        onPress={() =>
          router.push({
            pathname: '/seances/annuler',
            params: { creneau: row.slotId, date: row.date },
          })
        }
      />
    ) : (
      <View />
    );
  };

  return (
    <Screen title={h.title} error={loadFailed ? labels.common.loadFailed : undefined}>
      {history !== null && !history.anything && (
        // État vide (maquette « États vides », P1) : rien d'enregistré, de manquant ni de fermé.
        <Card testID="history-empty">
          <Text style={styles.text}>{h.empty}</Text>
          <Button
            label={h.start}
            disabled={newRollCall === null}
            onPress={() => newRollCall && router.push(newRollCall)}
          />
        </Card>
      )}
      {history?.anything && (
        <>
          <View style={styles.filters}>
            <FilterChip label={groupLabel} selected onPress={() => setChoosing('group')} />
            <FilterChip
              label={h.periods[period]}
              selected={period !== 'last30Days'}
              onPress={() => setChoosing('period')}
            />
          </View>
          {rows !== null && (
            <Card>
              {rows.map((row) => {
                const { key, ...view } = rowView(row);
                return (
                  <ListRow
                    key={key}
                    testID="history-row"
                    {...view}
                    onPress={() => open(row)}
                    right={cancelButton(row)}
                  />
                );
              })}
              {rows.length === 0 && <Text style={styles.text}>{h.noMatch}</Text>}
            </Card>
          )}
        </>
      )}
      <ChoiceList
        visible={choosing === 'group'}
        title={h.groupFilter}
        value={groupId}
        options={groupChoices}
        onChange={setGroupId}
        onClose={() => setChoosing(null)}
      />
      <ChoiceList
        visible={choosing === 'period'}
        title={h.periodFilter}
        value={period}
        options={PERIODS.map((p) => ({ value: p, label: h.periods[p] }))}
        onChange={choosePeriod}
        onClose={() => setChoosing(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing * 2 },
  text: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    color: theme.colors.texte,
    marginVertical: theme.spacing * 3,
  },
});
