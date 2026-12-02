// Liste de l'appel (maquettes « Appel », « Appel d'un groupe vide », « Appel de plusieurs groupes »,
// EX-10, EX-11, EX-34, ticket 052c). Un seul groupe : une carte, sans titre de section. Plusieurs :
// une section par groupe, par nom ; un membre inscrit à plusieurs groupes n'apparaît qu'une fois,
// dans la première de ses sections (Q13, en attente du porteur). La recherche filtre toutes les
// sections ; une section vide après la recherche disparaît, un seul message reste.
// Préparation (maquette « Préparation d'un appel », EX-36, ticket 055) : Attendu ↔ Excusé, sans
// « Ajouter des membres ».
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { matchesName, nextStatus, sortGroups } from '@/domain/attendance';
import type { AttendanceStatus } from '@/domain/validation';
import type { RosterMember } from '@/hooks/useRollCall';
import { StatusPill } from '@/ui/Attendance';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { NoMatch } from '@/ui/NoMatch';
import { Section } from '@/ui/Screen';

const t = labels.rollCall;

type Group = { id: number; name: string };

type Props = {
  /** Groupes appelés affichés. */
  groups: Group[];
  members: RosterMember[];
  /** Saisie de la recherche, appliquée seulement si `searchable` (EX-11). */
  query: string;
  searchable: boolean;
  statusOf: (memberId: number) => AttendanceStatus;
  busy: boolean;
  saved: boolean;
  onStatus: (memberId: number, status: AttendanceStatus) => void;
  /** « Ajouter des membres » d'un groupe sans inscrit (EX-12) ; absent en préparation. */
  onEnroll: (groupId: number) => void;
  /** Préparation (EX-36) : Présent affiché « Attendu », un appui bascule avec Excusé. */
  preparing?: boolean;
};

/** Section de chaque membre : la première de ses groupes dans l'ordre affiché (Q13). */
const sectionsOf = (groups: Group[], members: RosterMember[]) => {
  const sorted = sortGroups(groups);
  const home = (m: RosterMember) => sorted.find((g) => m.groupIds.includes(g.id)) ?? sorted[0];
  return sorted.map((group) => ({
    group,
    members: members.filter((m) => home(m)?.id === group.id),
    enrolled: members.some((m) => m.groupIds.includes(group.id)),
  }));
};

export const RollCallList = (props: Props) => {
  const { groups, members, query, searchable } = props;
  const keep = (list: RosterMember[]) =>
    searchable ? list.filter((m) => matchesName(query, m)) : list;
  const searching = searchable && query.trim() !== '';

  if (groups.length <= 1) {
    const shown = keep(members);
    return (
      <Card>
        <Rows {...props} list={shown} />
        {shown.length === 0 &&
          (members.length === 0 ? (
            <Empty {...props} groupId={groups[0]?.id} />
          ) : (
            <NoMatch query={query} />
          ))}
      </Card>
    );
  }

  // Section gardée : des membres à montrer, ou aucun inscrit hors recherche (son bouton).
  // Vide seulement parce que ses inscrits sont dans une section d'avant (Q13) : masquée.
  const sections = sectionsOf(groups, members)
    .map((s) => ({ ...s, shown: keep(s.members) }))
    .filter((s) => s.shown.length > 0 || (!searching && !s.enrolled));
  // Sans recherche, chaque membre a sa section : rien de masqué ne laisse la liste vide.
  if (sections.length === 0)
    return (
      <Card>
        <NoMatch query={query} />
      </Card>
    );
  return sections.map((s) => (
    <Fragment key={s.group.id}>
      <Section title={s.group.name} />
      <Card testID={`roll-call-section-${s.group.id}`}>
        <Rows {...props} list={s.shown} />
        {s.shown.length === 0 && <Empty {...props} groupId={s.group.id} />}
      </Card>
    </Fragment>
  ));
};

/** Statut suivant : EX-10 à l'appel ; Attendu (Présent) ↔ Excusé en préparation (EX-36). */
const next = (status: AttendanceStatus, preparing: boolean): AttendanceStatus =>
  !preparing ? nextStatus(status) : status === 'excused' ? 'present' : 'excused';

const Rows = (props: Props & { list: RosterMember[] }) => {
  const { list, statusOf, busy, saved, onStatus, preparing = false } = props;
  return list.map((m) => {
    const name = `${m.firstName} ${m.lastName}`;
    const status = statusOf(m.memberId);
    const shown = preparing && status === 'present' ? t.prepare.expected : labels.statuses[status];
    return (
      <Pressable
        key={m.memberId}
        accessibilityRole="button"
        accessibilityLabel={t.row(name, shown)}
        accessibilityHint={preparing ? t.prepare.rowHint : t.rowHint}
        disabled={busy || saved}
        onPress={() => onStatus(m.memberId, next(status, preparing))}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Text testID="roll-call-name" style={styles.name}>
          {name}
        </Text>
        <StatusPill status={status} prepared={preparing} />
      </Pressable>
    );
  });
};

/** Maquette « Appel d'un groupe vide » : inscrire des membres existants dès la date de l'appel. */
const Empty = (props: Props & { groupId: number | undefined }) => {
  const { groupId, busy, saved, onEnroll, preparing } = props;
  return (
    <>
      <Text style={styles.empty}>{t.noMember}</Text>
      {!saved && !preparing && groupId !== undefined && (
        <Button
          label={labels.group.addMembers}
          variant="secondary"
          disabled={busy}
          onPress={() => onEnroll(groupId)}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing * 2,
    minHeight: theme.minTouchTarget,
    paddingVertical: theme.spacing * 2,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.quadrillage,
  },
  pressed: { opacity: 0.6 },
  name: { flex: 1, fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texte },
  empty: { fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texteSecondaire },
});
