// Préparation d'un appel (maquette « Préparation d'un appel », EX-36, Q3, Q12, ticket 055) : avant
// l'heure de début, l'encadrant note les excusés. Deux statuts, Attendu (Présent) ↔ Excusé ; une
// préparation déjà posée revient intacte. Rien n'est écrit avant « Enregistrer la préparation »
// (Q12), jamais de brouillon (EX-14) ; sans compteur, commentaire ni ajout de membre (maquette).
// Quitter sans enregistrer perd les statuts, sans confirmation (lié à Q12, en attente du porteur).
// « Annuler la séance » (EX-38, ticket 062) ouvre « Que s'est-il passé ? » ; au retour, la séance
// est relue : fermée (annulée ou non planifiée) ou illisible, l'écran rend la main à l'accueil.
import { useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { SEARCH_FROM } from '@/domain/attendance';
import { toDisplayDate } from '@/domain/formats';
import type { AttendanceStatus } from '@/domain/validation';
import { notifyDataChanged } from '@/hooks/dataChanged';
import type { RosterMember } from '@/hooks/useRollCall';
import { useSessionState } from '@/hooks/useSessionState';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { errorMessage } from '@/ui/errorMessage';
import { RollCallList } from '@/ui/RollCallList';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';

const t = labels.rollCall;

/**
 * « Que s'est-il passé ? » ouvert depuis l'écran : en route (pas encore couvert), couvert, puis
 * revenu au premier plan avec la séance lue à ce moment, en attente d'une relecture plus récente.
 */
type CancelTrip = 'opening' | 'away' | { stale: unknown };

type Statuses = Record<number, AttendanceStatus>;

type Props = {
  /** Séance préparée et groupes affichés en sections. */
  call: { slotId: number; date: string; groups: { id: number; name: string }[] };
  /** Liste de l'appel, `null` pendant sa lecture. */
  members: RosterMember[] | null;
  title: string;
  /** Sous-titre de l'appel, sans « préparation » (ajouté ici, en gras). */
  subtitle: string;
  /** Lecture de l'appel en échec (créneau, saison, groupes, liste). */
  loadFailed: boolean;
  onBack: () => void;
  /**
   * Brouillon lu : en préparation, celui d'un autre appel, ou celui de cette séance qui ne peut plus
   * être repris (useRollCallTarget).
   */
  otherDraft: {
    slotId: number | null;
    sessionName: string | null;
    date: string;
    resumable: boolean;
  } | null;
  /**
   * La séance a commencé entre l'ouverture et l'appui (SESSION_NOT_PREPARABLE) : l'écran passe en
   * appel avec les statuts des membres de la liste, rien n'est perdu (Attendu devient Présent ;
   * l'appel écrit au brouillon ce qui diffère de la préparation enregistrée, 055b). Jamais avec le
   * brouillon d'un autre appel (EX-14) : l'écran reste en préparation et le dit.
   */
  onStarted: (statuses: Statuses) => void;
};

export const RollCallPreparation = (props: Props) => {
  const { members, onStarted, otherDraft } = props;
  const { slotId, date, groups } = props.call;
  const router = useRouter();
  const { session, loaded, loadFailed, prepare } = useSessionState(slotId, date);
  const [statuses, setStatuses] = useState<Statuses>({});
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  // Une préparation déjà posée revient intacte, une seule fois (les relectures ne l'écrasent pas).
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    if (!loaded || !session || initialized) return;
    setInitialized(true);
    if (session.state !== 'prepared') return;
    setStatuses(Object.fromEntries(session.statuses.map((x) => [x.memberId, x.status])));
  }, [loaded, session, initialized]);

  const statusOf = (memberId: number) => statuses[memberId] ?? 'present';
  const list = members ?? [];
  const searchable = list.length >= SEARCH_FROM;
  const ready = members !== null && initialized;
  const failed = props.loadFailed || loadFailed;

  // Sortie vers l'accueil (055, 062) : revenir à celui de la pile, jamais en empiler un second
  // (comme le retour à l'Historique, useSavedReturn) ; sans pile, le remplacer.
  const leaving = useRef(false);
  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    if (router.canDismiss()) router.dismissTo('/');
    else router.replace('/');
  }, [router]);

  // EX-38 (ticket 062) : aller-retour par « Que s'est-il passé ? ». Un seul écran ouvert à la fois ;
  // au retour, une relecture est demandée et les boutons attendent qu'elle dise la séance ouverte.
  const focused = useIsFocused();
  const [trip, setTrip] = useState<CancelTrip | null>(null);
  const tripping = useRef(false);
  const back = typeof trip === 'object' && trip !== null;
  const closed = session?.state === 'cancelled' || session?.state === 'unscheduled';
  useEffect(() => {
    if (trip === 'opening' && !focused) setTrip('away');
    else if (trip === 'away' && focused) {
      setTrip({ stale: session });
      notifyDataChanged();
    } else if (back && session !== trip.stale && !closed && !loadFailed) {
      tripping.current = false;
      setTrip(null);
    }
  }, [trip, back, focused, session, closed, loadFailed]);
  // Séance fermée, ou relecture en échec au retour (état inconnu) : plus rien à préparer ici,
  // retour à l'accueil plutôt qu'un écran mort. Jamais pendant que l'autre écran le couvre.
  useEffect(() => {
    if (focused && (closed || (back && loadFailed))) leave();
  }, [focused, closed, back, loadFailed, leave]);
  const locked = busy || trip !== null || closed;

  const openCancel = () => {
    if (tripping.current) return;
    tripping.current = true;
    setTrip('opening');
    router.push({ pathname: '/seances/annuler', params: { creneau: slotId, date } });
  };

  /** EX-14 (065) : brouillon lu de cette séance qui ne peut plus être repris. */
  const stuckHere = () =>
    otherDraft?.slotId === slotId && otherDraft.date === date && !otherDraft.resumable;

  /** Séance commencée : l'appel prend le relais, sauf si un autre appel est en cours (EX-14). */
  const start = () => {
    if (otherDraft) {
      // 066e : le brouillon de cette séance qui ne peut plus être repris a son texte (Q16) ;
      // celui d'un autre appel qui ne peut plus être repris ne dit pas « Reprenez-le » (revue).
      const group = otherDraft.sessionName ?? labels.draft.removedGroup;
      const inProgress = otherDraft.resumable
        ? labels.draft.inProgress
        : labels.draft.inProgressUnresumable;
      setError(
        stuckHere()
          ? labels.draft.notRecordable
          : inProgress(group, toDisplayDate(otherDraft.date)),
      );
      return;
    }
    onStarted(Object.fromEntries(list.map((m) => [m.memberId, statusOf(m.memberId)])));
  };

  /** EX-14 (065) : texte du refus par le brouillon de cette séance. */
  const blockedBy = () => (stuckHere() ? labels.draft.notRecordable : labels.draft.sameSession);

  const save = async () => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(undefined);
    try {
      // Seuls les membres de la liste sont envoyés : jamais un membre parti (NOT_ENROLLED).
      await prepare(list.map((m) => ({ memberId: m.memberId, status: statusOf(m.memberId) })));
      leave();
    } catch (e) {
      saving.current = false;
      setBusy(false);
      const code = (e as { code?: string } | null)?.code;
      if (code === 'SESSION_NOT_PREPARABLE') start();
      // EX-14 F-13 (065) : seul le brouillon de cette séance bloque une préparation (dépôt) ; lu
      // et ne pouvant plus être repris, il ne peut plus être enregistré.
      else if (code === 'DRAFT_IN_PROGRESS') setError(blockedBy());
      else setError(errorMessage(e));
    }
  };

  return (
    <Screen
      title={props.title}
      subtitle={
        <Text style={styles.subtitle}>
          {t.prepare.lead(props.subtitle)}
          <Text style={styles.mode}>{t.prepare.mode}</Text>
        </Text>
      }
      onBack={props.onBack}
      error={failed ? labels.common.loadFailed : error}
    >
      {ready && (
        <>
          <Card>
            <Text style={styles.explanation}>{t.prepare.explanation}</Text>
          </Card>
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
            groups={groups}
            members={list}
            query={query}
            searchable={searchable}
            statusOf={statusOf}
            busy={busy}
            saved={false}
            preparing
            onStatus={(memberId, next) => {
              setError(undefined);
              setStatuses((s) => ({ ...s, [memberId]: next }));
            }}
            onEnroll={() => undefined}
          />
          <Button label={t.prepare.save} disabled={locked} onPress={() => void save()} />
          {!failed && (
            <Button
              label={t.prepare.cancel}
              variant="secondary"
              disabled={locked}
              onPress={openCancel}
            />
          )}
        </>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  subtitle: { fontFamily: theme.fonts.digits, fontSize: 14, color: theme.colors.texteSecondaire },
  mode: { fontFamily: theme.fonts.textSemi },
  explanation: { fontFamily: theme.fonts.text, fontSize: 15, color: theme.colors.texteSecondaire },
});
