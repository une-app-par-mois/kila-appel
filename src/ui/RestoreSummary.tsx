// Éléments de la restauration communs à l'écran Restauration (ticket 014e) et à l'écran de
// récupération (ticket 014f) : carte de résumé de la confirmation (maquette « Restaurer ? »),
// boutons « Annuler » et « Remplacer mes données » (`DuoRow`, ticket 091a), carte d'un refus ou
// d'un échec. Ticket 116 (EX-45) : variante d'une sauvegarde de l'ancienne version (maquette
// `restauration-ancienne`) et son refus. Ticket 111n (EX-44) : variante de « Reprendre ? » (maquette
// `reprendre-anciennes`) par des props facultatives.
import { StyleSheet, Text } from 'react-native';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { toDisplayDate } from '@/domain/formats';
import type { Notice, RefusalReason } from '@/hooks/restoreFlow';
import { Card } from '@/ui/Card';
import { DuoRow, type DuoVariant, SCREEN_SIDES } from '@/ui/DuoRow';

const t = labels.restore;

// Messages du porteur (2026-11-27) : la cause précise reste dans le journal, pas à l'écran.
const REFUSED: Record<RefusalReason, string> = {
  NOT_SQLITE: t.notABackup,
  NOT_A_BACKUP: t.notABackup,
  TOO_LARGE: t.notABackup,
  DAMAGED: t.damaged,
  INVALID_DATA: t.damaged,
  NEWER_VERSION: t.newerVersion,
  // Ticket 116 : fichier reconnu comme sauvegarde de l'ancienne version, mais refusé.
  LEGACY_REFUSED: t.legacy.refused,
};

/** Message d'un refus ou d'un échec (rien n'a été modifié), ou null pour tout autre état. */
export const refusalOf = (state: { step: string; reason?: RefusalReason }): string | null => {
  if (state.step === 'rejected' && state.reason !== undefined) return REFUSED[state.reason];
  return state.step === 'failed' ? t.failed : null;
};

/**
 * Lignes propres à l'ancienne version (maquette `restauration-ancienne`) : dernière séance s'il y
 * en a une, corrections s'il y en a eu, lieu et nom de séance non repris.
 */
const LegacyLines = ({
  legacy,
  lastSession,
}: {
  legacy: NonNullable<Notice['summary']['legacy']>;
  lastSession: boolean;
}) => {
  const corrections = t.legacy.corrections(legacy.corrections);
  return (
    <>
      {lastSession && legacy.lastSession !== null && (
        <Text style={styles.note}>
          {t.legacy.lastSession}
          <Text style={styles.digits}>{toDisplayDate(legacy.lastSession)}</Text>
        </Text>
      )}
      {corrections !== null && <Text style={styles.text}>{corrections}</Text>}
      <Text style={styles.text}>{t.legacy.notKept}</Text>
    </>
  );
};

type SummaryProps = Notice & {
  /** Phrase de plus : données abîmées (récupération), anciennes données gardées (reprise). */
  note?: string;
  /** Remplace la phrase « remplacées » quand Ki&La n'a aucune donnée (ticket 111j). */
  into?: string;
  /** Ticket 111n (maquette `reprendre-anciennes`) : titre de la carte à la place du sien. */
  title?: string;
  /** Ticket 111n : suite de « … seront remplacées » à la place de « par celles de ce fichier. ». */
  replaceAfter?: string;
  /** Ticket 111n : faux, pas de ligne « Dernière séance ». */
  lastSession?: boolean;
  /** Ticket 111n : phrase secondaire en dernier, après celle de l'appel en cours. */
  footnote?: string;
};

/**
 * Résumé de la sauvegarde avant de remplacer. `note` : phrase de plus ; l'appel en cours n'est
 * annoncé que s'il y en a un. Une sauvegarde de l'ancienne version a son titre, sans date, et ses
 * lignes (ticket 116). `into` : « Reprise impossible » sans données dans Ki&La (ticket 111j).
 * `title`, `replaceAfter`, `lastSession` et `footnote` : écran « Reprendre ? » (ticket 111n).
 */
export const RestoreSummary = ({
  summary,
  draft,
  note,
  into,
  title,
  replaceAfter = t.replaceAfter,
  lastSession = true,
  footnote,
}: SummaryProps) => {
  const date = summary.backupDate === null ? null : toDisplayDate(summary.backupDate);
  const { legacy } = summary;
  return (
    <Card warning testID="restore-summary">
      <Text style={styles.title}>{title ?? (legacy ? t.legacy.title : t.backupOf(date))}</Text>
      <Text style={styles.counts}>
        {t.counts(summary.members, summary.groups, summary.recordedSessions)}
      </Text>
      {legacy && <LegacyLines legacy={legacy} lastSession={lastSession} />}
      {into !== undefined ? (
        <Text style={styles.text}>{into}</Text>
      ) : (
        <Text style={styles.text}>
          {t.replaceBefore}
          <Text style={styles.strong}>{t.replaceStrong}</Text>
          {replaceAfter}
        </Text>
      )}
      {note !== undefined && <Text style={styles.text}>{note}</Text>}
      {draft !== null && <Text style={styles.text}>{t.draft(draft.groupName)}</Text>}
      {footnote !== undefined && <Text style={styles.footnote}>{footnote}</Text>}
    </Card>
  );
};

type ActionsProps = {
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  /** Bouton de confirmation ; par défaut « Remplacer mes données » en Marge. */
  confirm?: { label: string; variant: DuoVariant };
};

const REPLACE = { label: t.confirm, variant: 'destructive' } as const;

/**
 * « Annuler » et « Remplacer mes données », désactivés pendant la restauration. Rangée hors de la
 * carte, dans `Screen` (Restauration, récupération, « Reprise impossible »).
 */
export const RestoreActions = ({ busy, onCancel, onConfirm, confirm = REPLACE }: ActionsProps) => (
  <DuoRow
    testID="restore-actions"
    fixed={SCREEN_SIDES}
    secondary={{ label: t.cancel, onPress: onCancel, disabled: busy }}
    primary={{ ...confirm, onPress: onConfirm, disabled: busy }}
  />
);

/** Refus ou échec : son message, puis « Rien n'a été modifié. Choisissez un autre fichier. » */
export const RestoreRefusal = ({ message }: { message: string }) => (
  <Card>
    <Text style={styles.title}>{message}</Text>
    <Text style={styles.note}>{t.nothingChanged}</Text>
  </Card>
);

/** « Vérification du fichier… » (réponse du porteur du 2026-11-27). */
export const RestoreVerifying = () => <Text style={styles.note}>{t.verifying}</Text>;

const styles = StyleSheet.create({
  title: { fontFamily: theme.fonts.textSemi, fontSize: 17, color: theme.colors.texte },
  counts: {
    fontFamily: theme.fonts.digits,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing,
  },
  text: {
    fontFamily: theme.fonts.text,
    fontSize: 15,
    color: theme.colors.texte,
    marginTop: theme.spacing * 2,
  },
  strong: { fontFamily: theme.fonts.title },
  digits: { fontFamily: theme.fonts.digits },
  note: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing,
  },
  // Paragraphe secondaire de la carte (`l-sous` de la maquette `reprendre-anciennes`).
  footnote: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
