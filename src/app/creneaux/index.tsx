// Créneaux de la saison active (maquette, EX-07, EX-33) : hebdomadaires, « Mercredi 14:00 – 15:30 »
// puis groupes · lieu ; ponctuels ensuite, dans une seconde carte (ticket 050). Un seul bouton
// « Nouveau créneau » (Q6, décision du porteur du 2026-11-30).
import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Slot } from '@/data/slotsRepo';
import { sortGroups } from '@/domain/attendance';
import { endTime } from '@/domain/slots';
import { useSeasons } from '@/hooks/useSeasons';
import { useSlots } from '@/hooks/useSlots';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ListRow } from '@/ui/ListRow';
import { Screen } from '@/ui/Screen';

const t = labels.slots;

/** « Mercredi 14:00 – 15:30 », ou la durée pour un créneau de 24 h ; `when` : jour ou dates. */
const schedule = (when: string, slot: Slot) =>
  slot.durationMin === 1440
    ? t.rowFullDay(when, slot.startTime, labels.duration(slot.durationMin))
    : t.row(when, slot.startTime, endTime(slot.startTime, slot.durationMin));

/**
 * D13 : hebdomadaire, groupes joints puis lieu. Ponctuel (décision du porteur du 2026-11-30) :
 * avec un nom, le nom puis « dates · groupes » (maquette) ; sans nom, dates et horaire, puis
 * groupes · lieu.
 */
const rowTexts = (slot: Slot): { title: string; subtitle: string } => {
  // Ticket 075 : groupes dans l'ordre de l'accueil (EX-34), pas l'ordre binaire du dépôt.
  const groups = t.groups(sortGroups(slot.groups).map((g) => g.name));
  const withPlace = t.details([groups, slot.place ?? ''].filter((p) => p !== ''));
  if (slot.weekday !== null)
    return { title: schedule(labels.weekdays[slot.weekday - 1] ?? '', slot), subtitle: withPlace };
  const dates = t.shortDates(slot.dates);
  return slot.name !== null
    ? { title: slot.name, subtitle: t.details([dates, groups].filter((p) => p !== '')) }
    : { title: schedule(dates, slot), subtitle: withPlace };
};

export default function Slots() {
  const router = useRouter();
  const { seasons, loadFailed: seasonsFailed } = useSeasons();
  const active = seasons?.find((s) => s.isActive);
  const { slots, loadFailed } = useSlots(active?.id ?? null);
  // Le dépôt rend les hebdomadaires d'abord, puis les ponctuels par première date.
  const cards = [
    slots?.filter((s) => s.weekday !== null) ?? [],
    slots?.filter((s) => s.weekday === null) ?? [],
  ].filter((list) => list.length > 0);
  return (
    <Screen
      title={t.title}
      subtitle={active && <Text style={styles.subtitle}>{active.name}</Text>}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      error={seasonsFailed || loadFailed ? labels.common.loadFailed : undefined}
    >
      {seasons !== null && active === undefined && (
        <Card>
          <Text style={styles.text}>{t.noActiveSeason}</Text>
          <Button label={t.toSeasons} onPress={() => router.push('/saisons')} />
        </Card>
      )}
      {cards.map((list) => (
        <Card key={list[0]?.weekday === null ? 'oneOff' : 'weekly'}>
          {list.map((slot) => (
            <ListRow
              key={slot.id}
              {...rowTexts(slot)}
              onPress={() => router.push(`/creneaux/${slot.id}`)}
            />
          ))}
        </Card>
      ))}
      {slots && slots.length === 0 && (
        <Card>
          <Text style={styles.text}>{t.empty}</Text>
          <Button label={t.create} onPress={() => router.push('/creneaux/nouveau')} />
        </Card>
      )}
      {slots && slots.length > 0 && (
        <Button label={t.create} onPress={() => router.push('/creneaux/nouveau')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontFamily: theme.fonts.text, fontSize: 14, color: theme.colors.texteSecondaire },
  text: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    color: theme.colors.texte,
    marginBottom: theme.spacing * 3,
  },
});
