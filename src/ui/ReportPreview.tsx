// Aperçu de la feuille du rapport PDF (maquette « Rapport PDF », ticket 041, EX-32) : une seule
// carte avec les vraies données (décision du porteur du 2026-11-28) : titre, période choisie,
// barre de la synthèse, puis la phrase qui annonce le contenu. La ligne d'un groupe archivé, la
// légende et la grille de la maquette illustrent le PDF et ne sont pas affichées.
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import type { StatusCounts } from '@/domain/attendanceRate';
import { toDisplayDate } from '@/domain/formats';
import type { StatsPeriod } from '@/domain/statsPeriod';
import { AttendanceBar } from '@/ui/AttendanceBar';
import { Card } from '@/ui/Card';

type Props = { period: StatsPeriod; counts: StatusCounts };

export const ReportPreview = ({ period, counts }: Props) => (
  <Card testID="report-preview">
    <Text style={styles.title}>{labels.report.title}</Text>
    <Text style={styles.period}>
      {labels.report.period(toDisplayDate(period.from), toDisplayDate(period.to))}
    </Text>
    {/* Barre de la synthèse, lue par le lecteur d'écran (NF-06) ; rien sans présence comptée. */}
    <AttendanceBar counts={counts} />
    <Text style={styles.text}>{labels.reportScreen.contents}</Text>
  </Card>
);

const styles = StyleSheet.create({
  title: { fontFamily: theme.fonts.textSemi, fontSize: 16, color: theme.colors.texte },
  period: { fontFamily: theme.fonts.digits, fontSize: 14, color: theme.colors.texteSecondaire },
  text: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
