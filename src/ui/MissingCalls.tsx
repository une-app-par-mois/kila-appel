// Appels manquants de l'accueil (maquette Accueil, EX-17) : les 5 plus récents, puis « et N
// autres » (décision du porteur du 2026-11-27) ; chacun ouvre son appel. Rien s'il n'y en a pas.
// « Annuler » sur la ligne (EX-38, Q5, ticket 056), hors de sa zone d'appui, lu avec la séance ;
// caché pour la séance de l'appel en cours (le dépôt la refuserait, EX-14). Sans chevron (maquette).
import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { weekdayOfDate } from '@/domain/occurrences';
import type { MissingRollCall } from '@/hooks/useRollCall';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ListRow } from '@/ui/ListRow';
import { Section } from '@/ui/Screen';

const SHOWN = 5;
const h = labels.home;

/** Jour, numéro et mois d'une date (« Mercredi », 11, « nov. »). */
export const dayParts = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return [
    labels.weekdays[weekdayOfDate(date) - 1] ?? '',
    day ?? 0,
    h.months[(month ?? 1) - 1] ?? '',
  ] as const;
};

export const missingLabel = (call: MissingRollCall) =>
  h.missingRow(...dayParts(call.date), call.startTime);

/** Séance de l'appel en cours (EX-14) : seuls son créneau et sa date comptent ici. */
type Props = { missing: MissingRollCall[]; draft: { slotId: number | null; date: string } | null };

export const MissingCalls = ({ missing, draft }: Props) => {
  const router = useRouter();
  if (missing.length === 0) return null;
  const rest = missing.length - SHOWN;
  return (
    <>
      <Section title={h.missing} />
      <Card>
        {missing.slice(0, SHOWN).map((call) => {
          const params = { creneau: call.slotId, date: call.date };
          const inProgress = draft?.slotId === call.slotId && draft.date === call.date;
          return (
            <ListRow
              key={`${call.slotId}|${call.date}`}
              testID="missing-call"
              dot
              chevron={false}
              title={call.sessionName}
              subtitle={missingLabel(call)}
              onPress={() => router.push({ pathname: '/appel', params })}
              right={
                inProgress ? undefined : (
                  <Button
                    label={h.cancel}
                    variant="compact"
                    accessibilityLabel={h.cancelRow(
                      call.sessionName,
                      ...dayParts(call.date),
                      call.startTime,
                    )}
                    onPress={() => router.push({ pathname: '/seances/annuler', params })}
                  />
                )
              }
            />
          );
        })}
        {rest > 0 && <Text style={styles.more}>{h.more(rest)}</Text>}
      </Card>
    </>
  );
};

const styles = StyleSheet.create({
  more: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    paddingVertical: theme.spacing * 2,
  },
});
