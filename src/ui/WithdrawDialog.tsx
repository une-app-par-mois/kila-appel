// Retrait d'un membre d'un groupe (maquette, EX-04) : écran entier sur Papier, date « à partir du »
// modifiable (premier jour sans lui), ce qui est gardé, « Annuler » sur un tiers et l'action sur
// deux tiers. L'action ne part qu'une fois à la fois ; l'erreur reste sous le champ. Date au pavé
// numérique, « / » ajoutés (089, RM-04).
import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { parseDisplayDate, toDisplayDate } from '@/domain/formats';
import { useStackedRow } from '@/hooks/useStackedRow';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { errorMessage } from '@/ui/errorMessage';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';

const t = labels.withdrawal;
// Rangée de boutons en grande taille de texte (NF-06, ticket 089 ; « Annule / r » vu à 2,0 au 087),
// décision du porteur du 2026-12-03, règle de la carte « Appel en cours » : un tiers et deux tiers ;
// deux moitiés quand « Annuler » ne tient plus dans son tiers ; l'un sous l'autre, « Annuler »
// d'abord, quand un mot ne tient plus dans sa moitié (useStackedRow, ticket 074). Marges fixes :
// retraits de l'écran, écart, et marges latérales de la zone sûre (`SafeAreaView` de `Screen`) ;
// la rangée est hors de la carte. Boutons : marges intérieures (24), bordure du secondaire (3).
// Mots : avance des glyphes de Plex Sans 600 plus 3 dp (« Annuler » 55,2 en 15 pt ; « Retirer »
// 54,7 et « groupe » 55,2 en 17 pt). À 411 dp : moitiés au-delà du texte 1,64, empilée au-delà de
// 2,47 ; en 2,0, empilée sous 357 dp.
const ROW_GAP = theme.spacing * 2.5;
const SCREEN_FIXED = theme.materials.retraitContenu + theme.materials.retraitDroit + ROW_GAP;
const cancelPart = (flex: number) => ({ flex, chrome: theme.spacing * 6 + 3, word: 58 });
const confirmPart = (flex: number) => ({ flex, chrome: theme.spacing * 6, word: 58 });
const THIRDS = [cancelPart(1), confirmPart(2)];
const HALVES = [cancelPart(1), confirmPart(1)];

type Props = {
  visible: boolean;
  title: string;
  /** Date proposée, stockée (AAAA-MM-JJ). */
  initialDate: string;
  /** Rend une promesse : une erreur (date avant le début…) s'affiche sous le champ. */
  onConfirm: (endDate: string) => Promise<void>;
  onCancel: () => void;
};

export const WithdrawDialog = ({ visible, title, initialDate, onConfirm, onCancel }: Props) => {
  const [date, setDate] = useState(toDisplayDate(initialDate));
  const [error, setError] = useState<string | undefined>();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();
  const fixed = SCREEN_FIXED + insets.left + insets.right;
  const halves = useStackedRow(fixed, THIRDS);
  const stacked = useStackedRow(fixed, HALVES);
  useEffect(() => {
    if (!visible) return;
    setDate(toDisplayDate(initialDate));
    setError(undefined);
  }, [visible, initialDate]);

  const confirm = async () => {
    const endDate = parseDisplayDate(date);
    if (endDate === null) {
      setError(labels.errors.DATE_INVALID);
      return;
    }
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await onConfirm(endDate);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onCancel}>
      <SafeAreaProvider>
        <Screen title={title} onBack={onCancel}>
          <Card>
            <TextField
              label={t.date}
              mono
              format="date"
              value={date}
              onChangeText={(value) => {
                setDate(value);
                setError(undefined);
              }}
              error={error}
            />
            <Text style={styles.note}>{t.kept}</Text>
          </Card>
          <View testID="withdraw-actions" style={[styles.actions, stacked && styles.stacked]}>
            <Button
              label={t.cancel}
              variant="secondary"
              flex={stacked ? undefined : 1}
              onPress={onCancel}
            />
            <Button
              label={t.confirm}
              flex={stacked ? undefined : halves ? 1 : 2}
              disabled={busy}
              onPress={() => void confirm()}
            />
          </View>
        </Screen>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  note: { fontFamily: theme.fonts.text, fontSize: 14, color: theme.colors.texteSecondaire },
  actions: { flexDirection: 'row', gap: ROW_GAP, marginTop: theme.spacing * 3 },
  stacked: { flexDirection: 'column' },
});
