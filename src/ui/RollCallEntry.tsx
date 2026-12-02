// Entrée de l'appel sur l'accueil (maquettes Accueil, Accueil avec un appel interrompu, Abandon) :
// - un brouillon (EX-14) : carte « Appel en cours », Abandonner (confirmé) ou Reprendre l'appel ;
//   elle remplace « Maintenant » ;
// - sinon « Maintenant » : la séance proposée (EX-09, titrée du nom du créneau, sinon de tous ses
//   groupes, Q17, tickets 052c et 066b),
//   « Annuler » (un tiers, EX-38, ticket 056 : même préparée) et « Faire l'appel » (deux tiers),
//   « Appel enregistré » si elle l'est (décision du 2026-11-27), sans bouton, ou « Aucune séance à
//   proposer. ». L'appel sans créneau
//   s'ouvre par l'onglet « Nouvel appel » (ticket 012).
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { joinFr } from '@/config/libelles/outils';
import { theme } from '@/config/theme';
import { sortGroups } from '@/domain/attendance';
import type { LocalNow } from '@/domain/occurrences';
import { endTime } from '@/domain/slots';
import { useGroups } from '@/hooks/useGroups';
import { draftRoute, useDraft, useProposedSession, useRoster } from '@/hooks/useRollCall';
import { useSeasons } from '@/hooks/useSeasons';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { errorMessage } from '@/ui/errorMessage';
import { Section } from '@/ui/Screen';

const d = labels.draft;
const h = labels.home;
/** Noms joints dans l'ordre des sections de l'appel (EX-34, ticket 052c). */
const joined = (groups: { id: number; name: string }[]) =>
  joinFr(sortGroups(groups).map((g) => g.name));

type Props = { now: LocalNow; onError: (message: string | undefined) => void };

export const RollCallEntry = ({ now, onError }: Props) => {
  const router = useRouter();
  const proposed = useProposedSession(now);
  const { draft, loaded: draftLoaded, loadFailed: draftFailed, discard } = useDraft();
  const call = proposed.session;
  const { roster } = useRoster(
    call ? call.groups.map((g) => g.id) : null,
    call?.date ?? '',
    call ? `${call.slot.id}|${call.date}` : '',
  );
  // Brouillon qui ne peut plus être repris : le pluriel seulement quand ses groupes en sont la cause
  // (saison encore active, aucun groupe actif et lié), pas un changement de saison (052c).
  const { seasons } = useSeasons();
  const stuck = draft && !draft.resumable ? (seasons?.find((s) => s.isActive)?.id ?? null) : null;
  const { groups: activeGroups } = useGroups(stuck);
  const { groups: archivedGroups } = useGroups(stuck, { archived: true });
  const inActiveSeason = (id: number) =>
    [...(activeGroups ?? []), ...(archivedGroups ?? [])].some((g) => g.id === id);
  const [confirm, setConfirm] = useState(false);
  const failed = proposed.loadFailed || draftFailed;
  useEffect(() => onError(failed ? labels.common.loadFailed : undefined), [failed, onError]);

  if (draft) {
    const group = draft.groups.length > 0 ? joined(draft.groups) : d.removedGroup;
    const groupsCause = draft.groups.length > 1 && draft.groups.some((g) => inActiveSeason(g.id));
    const absents = Object.values(draft.statuses).filter((s) => s === 'absent').length;
    // Un brouillon qui ne peut plus être repris (groupe supprimé ou archivé, saison changée…) ne
    // peut qu'être abandonné.
    const resume = draft.resumable ? () => router.push(draftRoute(draft)) : undefined;
    return (
      <>
        <Card warning>
          <Text style={styles.title}>{d.title}</Text>
          <Text style={styles.summary}>
            {d.summary(group, draft.startedAt, d.absents(absents))}
          </Text>
          {!resume && (
            <Text style={styles.summary}>{groupsCause ? d.unresumableMany : d.unresumable}</Text>
          )}
          <View style={styles.actions}>
            <Button
              label={d.abandon}
              variant="secondary"
              flex={1}
              onPress={() => setConfirm(true)}
            />
            {resume && <Button label={d.resume} flex={2} onPress={resume} />}
          </View>
        </Card>
        {confirm && (
          <ConfirmDialog
            visible
            title={d.abandonTitle}
            message={d.abandonMessage(group)}
            cancelLabel={d.keep}
            confirmLabel={d.abandonConfirm}
            onCancel={() => setConfirm(false)}
            onConfirm={() => {
              setConfirm(false);
              discard().catch((e) => onError(errorMessage(e)));
            }}
          />
        )}
      </>
    );
  }

  // Rien avant de savoir s'il y a un appel en cours : « Faire l'appel » mènerait à un appel bloqué.
  if (!proposed.loaded || !draftLoaded) return null;
  return (
    <>
      <Section title={h.now} />
      <Card>
        {call ? (
          <>
            <Text style={styles.big}>{call.name}</Text>
            {roster && (
              <Text style={styles.summary}>
                {h.session(
                  call.startTime,
                  endTime(call.startTime, call.slot.durationMin),
                  call.slot.place,
                  roster.length,
                )}
              </Text>
            )}
            {call.recorded ? (
              <Text style={styles.recorded}>{h.recorded}</Text>
            ) : (
              <View style={styles.actions}>
                <Button
                  label={h.cancel}
                  variant="secondary"
                  flex={1}
                  onPress={() =>
                    router.push({
                      pathname: '/seances/annuler',
                      params: { creneau: call.slot.id, date: call.date },
                    })
                  }
                />
                <Button
                  label={h.start}
                  flex={2}
                  onPress={() =>
                    router.push({
                      pathname: '/appel',
                      params: { creneau: call.slot.id, date: call.date },
                    })
                  }
                />
              </View>
            )}
          </>
        ) : (
          <Text style={styles.summary}>{labels.rollCall.noSession}</Text>
        )}
      </Card>
    </>
  );
};

const styles = StyleSheet.create({
  title: { fontFamily: theme.fonts.textSemi, fontSize: 17, color: theme.colors.texte },
  big: { fontFamily: theme.fonts.textSemi, fontSize: 20, color: theme.colors.texte },
  recorded: {
    fontFamily: theme.fonts.textSemi,
    fontSize: 15,
    color: theme.colors.encre,
    marginTop: theme.spacing * 2,
  },
  summary: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing,
  },
  actions: { flexDirection: 'row', gap: theme.spacing * 2, marginTop: theme.spacing * 3 },
});
