// Appel (charte §7, maquette Appel) : pastille de statut et compteur. Couleur, icône et libellé
// ensemble, jamais la couleur seule (EX-10, NF-06).
import { StyleSheet, Text, View } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { AttendanceStatus } from '@/domain/validation';
import { Icon } from '@/ui/Icon';

/**
 * Pastille : largeur minimale 84, rayon 10, Plex Sans 600 14, icône et libellé. En préparation
 * (EX-36, ticket 055), Présent s'affiche « Attendu » : fond blanc, contour 1,5, icône ○ (charte §7).
 */
export const StatusPill = ({
  status,
  prepared = false,
}: {
  status: AttendanceStatus;
  prepared?: boolean;
}) => {
  if (prepared && status === 'present') {
    const expected = theme.statuses.preparedPresent;
    return (
      <View
        style={[
          styles.pill,
          styles.outlined,
          { backgroundColor: expected.fond, borderColor: expected.bordure },
        ]}
      >
        <Icon name="expected" color={expected.texte} size={16} />
        <Text style={[styles.pillText, { color: expected.texte }]}>
          {labels.rollCall.prepare.expected}
        </Text>
      </View>
    );
  }
  const colors = theme.statuses[status];
  return (
    <View style={[styles.pill, { backgroundColor: colors.fond }]}>
      <Icon name={status} color={colors.texte} size={16} />
      <Text style={[styles.pillText, { color: colors.texte }]}>{labels.statuses[status]}</Text>
    </View>
  );
};

/**
 * Compteur : un carré à la couleur de chaque statut, son nombre et son libellé (Plex Mono). RM-01
 * (décision du porteur du 2026-11-27) : présents, retards compris (« 19 présents dont 2 retards »),
 * puis absents et excusés.
 */
export const AttendanceCounter = ({ counts }: { counts: Record<AttendanceStatus, number> }) => {
  const c = labels.rollCall.counter;
  const items: [AttendanceStatus, string][] = [
    ['present', c.attending(counts.present + counts.late, counts.late)],
    ['absent', c.absent(counts.absent)],
    ['excused', c.excused(counts.excused)],
  ];
  return (
    <View style={styles.counter}>
      {items.map(([status, text]) => (
        <View key={status} style={styles.count}>
          <View style={[styles.square, { backgroundColor: theme.statuses[status].fond }]} />
          <Text style={styles.countText}>{text}</Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    minWidth: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing,
    paddingHorizontal: theme.spacing * 2,
    paddingVertical: theme.spacing * 1.5,
    borderRadius: theme.radii.pastille,
  },
  // Contour retranché du remplissage : la pastille « Attendu » garde la taille des autres.
  outlined: {
    borderWidth: 1.5,
    paddingHorizontal: theme.spacing * 2 - 1.5,
    paddingVertical: theme.spacing * 1.5 - 1.5,
  },
  pillText: { fontFamily: theme.fonts.textSemi, fontSize: 14 },
  counter: { flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.spacing * 3.5, rowGap: 6 },
  count: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing * 1.5 },
  square: { width: 12, height: 12, borderRadius: 2 },
  countText: { fontFamily: theme.fonts.digits, fontSize: 14, color: theme.colors.texte },
});
