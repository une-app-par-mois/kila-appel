// Frise des séances de l'accueil (maquette Accueil complet, F-12, EX-35, ticket 060) : défilement
// horizontal, une pastille par séance (date courte, groupe, état écrit : jamais la couleur seule,
// NF-06), centrée à la première lecture et à chaque changement de jour. Un appui : Fait, Annulée et
// Non planifiée → la séance (détail, ou « Rétablir la séance », 057) ; les autres → l'appel, qui
// s'ouvre en préparation avant l'heure (055) ou reprend l'appel en cours (EX-14). Sans
// créneau : la carte de la maquette ; sans saison active ou sans séance dans la période : rien.
// Titre « Séances » au-dessus, seulement quand la frise affiche quelque chose (ticket 080).
// Appui long (ou action du lecteur d'écran) sur À venir et Préparée → « Que s'est-il passé ? »
// (EX-38, ticket 062b) ; la séance du moment a déjà « Annuler » sur sa carte.
import { useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { Strip } from '@/data/stripRepo';
import { type IsoDate, weekdayOfDate } from '@/domain/occurrences';
import { centerTarget, type StripItem, type StripState, stripOffset } from '@/domain/strip';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Section } from '@/ui/Screen';

const l = labels.strip;
/** Largeur de la maquette, à la taille de texte normale ; elle grandit avec le texte. */
const PILL_WIDTH = 92;
const GAP = theme.spacing * 2;
const { colors } = theme;

/** Séance du moment (Plus tard, En cours, Terminée, Préparée, 081c) : bordure de « Maintenant » (maquette). */
const CURRENT = { border: { borderWidth: 2, borderColor: colors.encre }, state: colors.encre };
/** Couleurs de la maquette ; Annulée et Non planifiée en Texte secondaire (charte, EX-38). */
const LOOKS: Record<StripState, { border?: object; state: string }> = {
  missing: { border: { borderWidth: 1.5, borderColor: colors.marge }, state: colors.marge },
  done: { state: colors.encre },
  live: CURRENT,
  later: CURRENT,
  ended: CURRENT,
  preparedNow: CURRENT,
  prepared: { state: colors.texteSecondaire },
  upcoming: { state: colors.texteSecondaire },
  cancelled: { state: theme.sessionStates.cancelled.texte },
  unscheduled: { state: theme.sessionStates.unscheduled.texte },
};
const OPENS_SESSION: readonly StripState[] = ['done', 'cancelled', 'unscheduled'];
const CANCELLABLE: readonly StripState[] = ['upcoming', 'prepared'];
const CANCEL_ACTIONS = [{ name: 'cancel', label: l.cancel }];
/** Plus long que le défaut (500 ms) : un appui lent ouvre encore la préparation (062b). */
const LONG_PRESS_MS = 800;

const pillLabel = (item: StripItem) => {
  const [, month, day] = item.date.split('-').map(Number);
  return l.pill(
    labels.weekdays[weekdayOfDate(item.date) - 1] ?? '',
    day ?? 0,
    l.monthsLong[(month ?? 1) - 1] ?? '',
    item.startTime,
    item.label ?? labels.history.removedGroup,
    l.states[item.state],
  );
};

type Props = { strip: Strip | null; today: IsoDate };

export const SessionStrip = ({ strip, today }: Props) => {
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const width = PILL_WIDTH * Math.max(1, fontScale);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const centeredOn = useRef<IsoDate | null>(null);

  useEffect(() => {
    const index =
      strip && viewport > 0 && content > 0 ? centerTarget(strip, today, centeredOn.current) : null;
    if (index === null) return;
    centeredOn.current = today;
    scroll.current?.scrollTo({
      x: stripOffset(index, width, GAP, viewport, content),
      animated: false,
    });
  }, [strip, viewport, content, today, width]);

  // Sans saison active, rien : les écrans de saisons traitent ce cas (aucun texte hors maquette).
  if (!strip || strip.empty === 'noSeason') return null;
  const { items } = strip;
  if (strip.empty)
    return (
      <>
        <Section title={l.title} />
        <Card>
          <Text style={styles.empty}>{l.empty}</Text>
          <Button label={labels.slots.create} onPress={() => router.push('/creneaux/nouveau')} />
        </Card>
      </>
    );
  if (items.length === 0) return null;

  const open = (item: StripItem) =>
    OPENS_SESSION.includes(item.state) && item.sessionId !== null
      ? router.push({ pathname: '/seances/[id]', params: { id: item.sessionId } })
      : router.push({ pathname: '/appel', params: { creneau: item.slotId ?? 0, date: item.date } });
  /** Sans créneau (appel libre), rien à annuler : l'écran attend un créneau. */
  const cancel = (item: StripItem) =>
    CANCELLABLE.includes(item.state) && item.slotId !== null
      ? () =>
          router.push({
            pathname: '/seances/annuler',
            params: { creneau: item.slotId, date: item.date },
          })
      : undefined;

  return (
    <>
      <Section title={l.title} />
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(e) => setViewport(e.nativeEvent.layout.width)}
        onContentSizeChange={(w) => setContent(w)}
        contentContainerStyle={styles.row}
      >
        {items.map((item) => {
          const look = LOOKS[item.state];
          const onCancel = cancel(item);
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={pillLabel(item)}
              onPress={() => open(item)}
              onLongPress={onCancel}
              delayLongPress={LONG_PRESS_MS}
              accessibilityActions={onCancel && CANCEL_ACTIONS}
              onAccessibilityAction={
                onCancel && ((e) => e.nativeEvent.actionName === 'cancel' && onCancel())
              }
              style={({ pressed }) => [
                styles.pill,
                { width },
                look.border,
                pressed && styles.pressed,
              ]}
            >
              {/* Lu une fois, par le libellé du bouton (NF-06). */}
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Text style={styles.day}>
                  {l.day(
                    labels.weekdaysAbbr[weekdayOfDate(item.date) - 1] ?? '',
                    Number(item.date.slice(8)),
                  )}
                </Text>
                <Text style={styles.group} numberOfLines={2}>
                  {item.label ?? labels.history.removedGroup}
                </Text>
                <Text style={[styles.state, { color: look.state }]}>{l.states[item.state]}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  row: { gap: GAP, paddingVertical: theme.spacing * 1.5 },
  pill: {
    minHeight: theme.minTouchTarget,
    backgroundColor: colors.blanc,
    borderWidth: 1,
    borderColor: colors.quadrillage,
    // Rayon de la maquette (`.pastel`, 12) ; `pastille` est réservé aux pastilles de statut.
    borderRadius: theme.radii.champ,
    padding: theme.spacing * 2,
  },
  pressed: { opacity: 0.6 },
  day: { fontFamily: theme.fonts.digits, fontSize: theme.minTextSize, color: colors.texte },
  // Le nom mord de 8 dp sur la marge intérieure, à droite seulement, comme le mot qui déborde dans
  // la maquette ; il reste aligné à gauche sur la date et l'état (ticket 076, NF-06, décisions du
  // porteur du 2026-12-02) : 82 dp au lieu de 74 à la taille normale.
  group: {
    fontFamily: theme.fonts.textSemi,
    fontSize: 16,
    color: colors.texte,
    marginRight: -2 * theme.spacing,
  },
  state: {
    fontFamily: theme.fonts.textSemi,
    fontSize: theme.minTextSize,
    marginTop: theme.spacing,
  },
  empty: {
    fontFamily: theme.fonts.text,
    fontSize: 15,
    color: colors.texte,
    marginBottom: theme.spacing * 3,
  },
});
