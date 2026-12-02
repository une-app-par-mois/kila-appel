// Entrée de l'appel sur l'accueil (maquettes Accueil, Accueil avec un appel interrompu, Abandon) :
// - un brouillon (EX-14) : carte « Appel en cours », Abandonner (confirmé) ou Reprendre l'appel ;
//   elle remplace « Maintenant » ; nommée par son créneau, sinon ses groupes (Q17, 066c) ;
// - sinon « Maintenant » : la séance proposée (EX-09, titrée du nom du créneau, sinon de tous ses
//   groupes, Q17, tickets 052c et 066b),
//   « Annuler » (un tiers, EX-38, ticket 056 : même préparée) et « Faire l'appel » (deux tiers),
//   « Appel enregistré » si elle l'est (décision du 2026-11-27), sans bouton, ou « Aucune séance à
//   proposer. ». L'appel sans créneau
//   s'ouvre par l'onglet « Nouvel appel » (ticket 012).
// Écran étroit ou grand texte (ticket 074, NF-06) : les deux boutons passent l'un sous l'autre,
// pleine largeur, dans le même ordre.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { LocalNow } from '@/domain/occurrences';
import { endTime } from '@/domain/slots';
import { useGroups } from '@/hooks/useGroups';
import { draftRoute, useDraft, useProposedSession, useRoster } from '@/hooks/useRollCall';
import { useSeasons } from '@/hooks/useSeasons';
import { useStackedRow } from '@/hooks/useStackedRow';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { errorMessage } from '@/ui/errorMessage';
import { Section } from '@/ui/Screen';

const d = labels.draft;
const h = labels.home;
// Largeurs (dp, texte normal, fenêtre comprise) sous lesquelles la rangée s'empile (ticket 074) :
// mesurées sur l'émulateur à 320 dp, « Annuler » (Plex Sans 600, 15) demande 56 dp, donc une
// fenêtre de 351 dp ; « Abandonner », 86 dp, donc 444 dp. Un peu de marge au-dessus.
const NOW_ROW_MIN_WIDTH = 360;
const DRAFT_ROW_MIN_WIDTH = 450;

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
  const stackNow = useStackedRow(NOW_ROW_MIN_WIDTH);
  const stackDraft = useStackedRow(DRAFT_ROW_MIN_WIDTH);
  const failed = proposed.loadFailed || draftFailed;
  useEffect(() => onError(failed ? labels.common.loadFailed : undefined), [failed, onError]);

  if (draft) {
    const group = draft.sessionName ?? d.removedGroup;
    const groupsCause = draft.groups.length > 1 && draft.groups.some((g) => inActiveSeason(g.id));
    const absents = Object.values(draft.statuses).filter((s) => s === 'absent').length;
    // Un brouillon qui ne peut plus être repris (groupe supprimé ou archivé, saison changée…) ne
    // peut qu'être abandonné.
    const resume = draft.resumable ? () => router.push(draftRoute(draft)) : undefined;
    // Q16 (066e) : sans aucun groupe restant, le texte ne parle pas d'un groupe qui n'est pas affiché.
    const unresumableText =
      draft.groups.length === 0
        ? d.unresumableNoGroup
        : groupsCause
          ? d.unresumableMany
          : d.unresumable;
    return (
      <>
        <Card warning>
          <Text style={styles.title}>{d.title}</Text>
          <Text style={styles.summary}>
            {d.summary(group, draft.startedAt, d.absents(absents))}
          </Text>
          {!resume && <Text style={styles.summary}>{unresumableText}</Text>}
          <View testID="draft-actions" style={[styles.actions, stackDraft && styles.stacked]}>
            <Button
              label={d.abandon}
              variant="secondary"
              flex={stackDraft ? undefined : 1}
              onPress={() => setConfirm(true)}
            />
            {resume && (
              <Button label={d.resume} flex={stackDraft ? undefined : 2} onPress={resume} />
            )}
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
              <View testID="now-actions" style={[styles.actions, stackNow && styles.stacked]}>
                <Button
                  label={h.cancel}
                  variant="secondary"
                  flex={stackNow ? undefined : 1}
                  onPress={() =>
                    router.push({
                      pathname: '/seances/annuler',
                      params: { creneau: call.slot.id, date: call.date },
                    })
                  }
                />
                <Button
                  label={h.start}
                  flex={stackNow ? undefined : 2}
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
  stacked: { flexDirection: 'column' },
});
