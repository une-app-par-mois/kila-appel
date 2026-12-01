// Préparation d'un appel (maquette « Préparation d'un appel », EX-36, Q3, Q12, ticket 055) : avant
// l'heure de début, l'encadrant note les excusés. Deux statuts, Attendu (Présent) ↔ Excusé ; une
// préparation déjà posée revient intacte. Rien n'est écrit avant « Enregistrer la préparation »
// (Q12), jamais de brouillon (EX-14) ; sans compteur, commentaire ni ajout de membre (maquette).
// Quitter sans enregistrer perd les statuts, sans confirmation (lié à Q12).
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { SEARCH_FROM } from '@/domain/attendance';
import type { AttendanceStatus } from '@/domain/validation';
import type { RosterMember } from '@/hooks/useRollCall';
import { useSessionState } from '@/hooks/useSessionState';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { errorMessage } from '@/ui/errorMessage';
import { RollCallList } from '@/ui/RollCallList';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';

const t = labels.rollCall;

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
   * La séance a commencé entre l'ouverture et l'appui (SESSION_NOT_PREPARABLE) : l'écran passe en
   * appel avec ces statuts, rien n'est perdu (Attendu devient Présent, Excusé est écrit tout de
   * suite dans le brouillon).
   */
  onStarted: (statuses: Statuses) => void;
};

export const RollCallPreparation = (props: Props) => {
  const { members, onStarted } = props;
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

  const save = async () => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      // Seuls les membres de la liste sont envoyés : jamais un membre parti (NOT_ENROLLED).
      await prepare(list.map((m) => ({ memberId: m.memberId, status: statusOf(m.memberId) })));
      router.replace('/');
    } catch (e) {
      saving.current = false;
      setBusy(false);
      if ((e as { code?: string } | null)?.code === 'SESSION_NOT_PREPARABLE') onStarted(statuses);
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
      error={props.loadFailed || loadFailed ? labels.common.loadFailed : error}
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
            onStatus={(memberId, next) => setStatuses((s) => ({ ...s, [memberId]: next }))}
            onEnroll={() => undefined}
          />
          <Button label={t.prepare.save} disabled={busy} onPress={() => void save()} />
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
