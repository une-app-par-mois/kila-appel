// Appel (maquette Appel, EX-09 à EX-15, EX-39) : `?creneau=<id>&date=<AAAA-MM-JJ>`, ou `?groupe=`
// sans créneau (`useRollCallTarget`). Un appui passe au statut suivant. Statuts, commentaire et
// brouillon (EX-14, 011) : `useRollCallStatuses`, écrit à chaque changement, repris à la
// réouverture ; un brouillon d'un autre appel bloque celui-ci (décision du 2026-11-27). Avant l'heure de début :
// préparation (EX-36, ticket 055, `RollCallPreparation`), puis l'appel si la séance a commencé.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { joinFr } from '@/config/libelles/outils';
import { theme } from '@/config/theme';
import { countStatuses, SEARCH_FROM, sortGroups } from '@/domain/attendance';
import { toDisplayDate } from '@/domain/formats';
import { weekdayOfDate } from '@/domain/occurrences';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { draftRoute, useDraft, useRollCall, useRoster } from '@/hooks/useRollCall';
import { useRollCallStatuses } from '@/hooks/useRollCallStatuses';
import { useRollCallTarget } from '@/hooks/useRollCallTarget';
import { useSavedReturn } from '@/hooks/useSavedReturn';
import { useSlot } from '@/hooks/useSlots';
import { AttendanceCounter } from '@/ui/Attendance';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { errorMessage } from '@/ui/errorMessage';
import { RollCallList } from '@/ui/RollCallList';
import { RollCallPreparation } from '@/ui/RollCallPreparation';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';

const t = labels.rollCall;

export default function RollCallScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ creneau?: string; groupe?: string; date?: string }>();
  const { target, title, problem, blockingDraft, loadFailed, draftWritten } =
    useRollCallTarget(params);
  // Clé de l'appel (créneau et date, ou groupe choisi), pas de ses groupes : un groupe qui sort ne
  // fait ni reprendre le brouillon une seconde fois, ni vider la liste (RM-03, 052b1).
  const targetKey =
    target && `${target.slotId}|${target.slotId === null ? target.group.id : ''}|${target.date}`;
  const calledIds = target?.groups.map((g) => g.id) ?? null;
  const { roster, loadFailed: rosterFailed } = useRoster(
    calledIds,
    target?.date ?? '',
    targetKey ?? '',
  );
  const { record } = useRollCall();
  // Liens du créneau, relus à chaque changement : un groupe délié n'est pas proposé à l'ajout (Q8).
  const { slot } = useSlot(target?.slotId ?? 0);
  const draft = useDraft();
  const call = useRollCallStatuses({ draft, target, targetKey, calledIds, draftWritten });
  const { statusOf, comment, commentError, formError } = call;

  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState(false);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  // Préparation dont la séance a commencé : message du relais vers l'appel (055).
  const [started, setStarted] = useState<string | undefined>();

  // Les écritures du brouillon ne rechargent pas les autres écrans : l'accueil le fait ici.
  useEffect(() => () => notifyDataChanged(), []);

  // « Appel enregistré », puis retour à l'Historique (ticket 013).
  useSavedReturn(saved);

  // Après « Enregistrer », la liste enregistrée et ses sections restent affichées telles quelles.
  type Kept = { members: NonNullable<typeof roster>; groups: { id: number; name: string }[] };
  const [kept, setKept] = useState<Kept | null>(null);
  const members = kept?.members ?? roster ?? [];
  const shownGroups = kept?.groups ?? target?.groups ?? [];
  const counts = countStatuses(members.map((m) => statusOf(m.memberId)));
  // EX-11 : à partir de 20 membres au total, toutes sections comprises (ticket 052c).
  const searchable = members.length >= SEARCH_FROM;

  const save = async () => {
    if (!target || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      await call.flush();
      await record({
        slotId: target.slotId,
        groupIds: calledIds ?? [],
        date: target.date,
        startTime: target.startTime,
        statuses: members.map((m) => ({ memberId: m.memberId, status: statusOf(m.memberId) })),
        comment,
      });
      call.markRecorded();
      setKept({ members, groups: shownGroups });
      setSaved(true);
    } catch (e) {
      const code = (e as { code?: string } | null)?.code;
      if (code === 'COMMENT_TOO_LONG') call.setCommentError(errorMessage(e));
      // EX-14 (065) : l'enregistrement ne refuse DRAFT_IN_PROGRESS que pour le brouillon de cet
      // appel qui ne peut plus être repris (sessionRecord, checkDraft).
      else if (code === 'DRAFT_IN_PROGRESS') call.setFormError(labels.draft.notRecordable);
      else call.setFormError(errorMessage(e));
      saving.current = false;
      setBusy(false);
    }
  };

  // EX-14 Q16 (066e) : bloqué par le brouillon de cette séance qui ne peut plus être repris
  // (`target` vaut null au refus : comparaison avec les paramètres de l'écran).
  const stuckHere =
    blockingDraft !== null &&
    !blockingDraft.resumable &&
    blockingDraft.slotId !== null &&
    // Lu comme `useRollCallTarget` (`id()`) : `creneau=0x7` n'est pas le créneau 7.
    /^\d+$/.test(params.creneau ?? '') &&
    blockingDraft.slotId === Number(params.creneau) &&
    blockingDraft.date === params.date;
  // 066e (revue) : un autre appel qui ne peut plus être repris n'est pas « à reprendre ».
  const inProgress = blockingDraft?.resumable
    ? labels.draft.inProgress
    : labels.draft.inProgressUnresumable;
  const error =
    loadFailed || rosterFailed
      ? labels.common.loadFailed
      : stuckHere
        ? labels.draft.notRecordable
        : blockingDraft
          ? inProgress(
              blockingDraft.sessionName ?? labels.draft.removedGroup,
              toDisplayDate(blockingDraft.date),
            )
          : problem
            ? labels.errors[problem]
            : (formError ?? started);
  const ready = target && (kept ?? roster);
  // EX-34 (ticket 052c) : nom du créneau, sinon les groupes des sections, joints.
  const screenTitle = target
    ? target.slotName || joinFr(sortGroups(shownGroups).map((g) => g.name)) || title
    : title;
  const subtitle = target
    ? t.subtitle(
        labels.weekdaysAbbr[weekdayOfDate(target.date) - 1] ?? '',
        toDisplayDate(target.date),
        target.startTime,
        target.place,
        shownGroups.length,
      )
    : undefined;
  // EX-12 : nouveau membre inscrit au groupe à la date de la séance, puis retour à l'appel.
  const enrollMembers = (groupId: number) => {
    if (!target) return;
    router.push({
      pathname: '/groupes/[id]/inscrire',
      params: { id: groupId, debut: target.date },
    });
  };

  const addMember = () => {
    if (!target) return;
    // Le nouveau membre doit apparaître au retour : la recherche est vidée.
    setQuery('');
    // Q8 (ticket 052d) : à plusieurs groupes, ceux des sections encore liés au créneau, à choisir
    // (Nouveau membre ne garde que les actifs) ; sinon celui de l'appel.
    const linked = (id: number) =>
      target.slotId === null || (slot?.groups.some((g) => g.id === id) ?? false);
    const ids = sortGroups(target.groups)
      .map((g) => g.id)
      .filter(linked);
    const group =
      target.groups.length > 1 ? { groupes: ids.join(',') } : { groupe: target.group.id };
    router.push({
      pathname: '/membres/nouveau',
      params: { ...group, debut: target.date, retour: '1', appel: '1' },
    });
  };

  if (target?.mode === 'prepare' && target.slotId !== null && subtitle && !started)
    return (
      <RollCallPreparation
        call={{ slotId: target.slotId, date: target.date, groups: shownGroups }}
        members={roster}
        title={screenTitle ?? t.entry}
        subtitle={subtitle}
        loadFailed={loadFailed || rosterFailed}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        otherDraft={draft.draft}
        onStarted={(prepared) => {
          setStarted(t.prepare.started);
          call.start(prepared);
        }}
      />
    );

  return (
    <Screen
      title={screenTitle ?? t.entry}
      subtitle={subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      error={error}
    >
      {blockingDraft?.resumable && (
        <Button
          label={labels.draft.resume}
          onPress={() => router.replace(draftRoute(blockingDraft))}
        />
      )}
      {ready && (
        <>
          <Card>
            <AttendanceCounter counts={counts} />
          </Card>
          <Text style={styles.draftLine}>{labels.draft.savedOnEachTap}</Text>
          {searchable && (
            <TextField
              label={t.search}
              labelHidden
              placeholder={t.searchPlaceholder}
              value={query}
              onChangeText={setQuery}
            />
          )}
          <RollCallList
            groups={shownGroups}
            members={members}
            query={query}
            searchable={searchable}
            statusOf={statusOf}
            busy={busy}
            saved={saved}
            onStatus={call.setStatus}
            onEnroll={enrollMembers}
          />
          {!saved && (
            <Button label={t.addMember} variant="secondary" disabled={busy} onPress={addMember} />
          )}
          <TextField
            label={t.comment}
            hint={t.optional}
            multiline
            editable={!busy && !saved}
            value={comment}
            onChangeText={call.changeComment}
            error={commentError}
          />
          {saved ? (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.saved}>
              {t.saved}
            </Text>
          ) : (
            <Button label={t.save} disabled={busy} onPress={() => void save()} />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontFamily: theme.fonts.digits, fontSize: 14, color: theme.colors.texteSecondaire },
  draftLine: {
    fontFamily: theme.fonts.text,
    fontSize: 13,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing,
  },
  saved: {
    fontFamily: theme.fonts.textSemi,
    fontSize: 17,
    color: theme.colors.encre,
    textAlign: 'center',
    marginVertical: theme.spacing * 4,
  },
});
