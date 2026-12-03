// Confirmation d'une action destructive (EX-01, EX-02, ABS-05), comme la maquette : écran entier,
// titre en en-tête, ce qui sera effacé dans une carte bordée de Marge, ce qui est gardé en dessous,
// « Garder » sur un tiers et l'action destructive en Marge sur deux tiers ; deux moitiés, puis l'un
// sous l'autre, en grande taille de texte (`DuoRow`, ticket 091a, NF-06). L'action ne part qu'une
// fois par ouverture (double appui).
import { type ReactNode, useEffect, useRef } from 'react';
import { Modal, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { theme } from '@/config/theme';
import { Card } from '@/ui/Card';
import { DuoRow, SCREEN_SIDES } from '@/ui/DuoRow';
import { Screen } from '@/ui/Screen';

type Props = {
  visible: boolean;
  title: string;
  /** Ce qui sera effacé ; texte, ou textes imbriqués pour un mot en gras (purge, ticket 015b). */
  message: ReactNode;
  /** Ce qui est gardé (« Les membres sont conservés. »). */
  note?: string;
  cancelLabel: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Confirmation sans effacement (« Faire un autre appel ») : bouton principal, pas rouge. */
  harmless?: boolean;
  /**
   * Action en cours (purge, ticket 015b) : boutons désactivés, retour caché, retour du système
   * ignoré, comme l'écran Restauration ; la confirmation ne se ferme pas avant la fin.
   */
  busy?: boolean;
  /**
   * Action seule désactivée, « Garder » et le retour restant actifs (verrou commun pendant un
   * export, une restauration ou un effacement : décision du porteur du 2026-12-03, ticket 084).
   */
  confirmDisabled?: boolean;
};

export const ConfirmDialog = ({
  visible,
  title,
  message,
  note,
  cancelLabel,
  confirmLabel,
  onConfirm,
  onCancel,
  harmless = false,
  busy = false,
  confirmDisabled = false,
}: Props) => {
  const confirmed = useRef(false);
  useEffect(() => {
    if (visible) confirmed.current = false;
  }, [visible]);
  const cancel = () => {
    if (!busy) onCancel();
  };
  const confirmOnce = () => {
    if (confirmed.current) return;
    confirmed.current = true;
    onConfirm();
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={cancel}>
      <SafeAreaProvider>
        <Screen title={title} onBack={busy ? undefined : cancel}>
          <Card warning>
            <Text style={styles.message}>{message}</Text>
            {note !== undefined && <Text style={styles.note}>{note}</Text>}
          </Card>
          <DuoRow
            testID="confirm-actions"
            fixed={SCREEN_SIDES}
            secondary={{ label: cancelLabel, onPress: cancel, disabled: busy }}
            primary={{
              label: confirmLabel,
              variant: harmless ? 'primary' : 'destructive',
              onPress: confirmOnce,
              disabled: busy || confirmDisabled,
            }}
          />
        </Screen>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  message: { fontFamily: theme.fonts.text, fontSize: 16, color: theme.colors.texte },
  note: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginTop: theme.spacing * 2,
  },
});
