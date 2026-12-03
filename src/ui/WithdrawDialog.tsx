// Retrait d'un membre d'un groupe (maquette, EX-04) : écran entier sur Papier, date « à partir du »
// modifiable (premier jour sans lui), ce qui est gardé, « Annuler » sur un tiers et l'action sur
// deux tiers. L'action ne part qu'une fois à la fois ; l'erreur reste sous le champ. Date au pavé
// numérique, « / » ajoutés (089) ; boutons l'un sous l'autre quand « Annuler » ne tient plus (089).
import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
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
// Rangée qui s'empile (ticket 074, useStackedRow), hors de la carte : retraits de l'écran et écart.
// Boutons : marges intérieures (24) et bordure du secondaire (3). Mots : avance des glyphes de Plex
// Sans 600 plus 3 dp (« Annuler » 55,2 en 15 pt ; « Retirer » 54,7 et « groupe » 55,2 en 17 pt).
// À 411 dp, empilée au-delà de la taille de texte 1,64 (vu coupé en « Annule / r » à 2,0, 087).
const ROW_GAP = theme.spacing * 2.5;
const ROW = {
  fixed: theme.materials.retraitContenu + theme.materials.retraitDroit + ROW_GAP,
  parts: [
    { flex: 1, chrome: theme.spacing * 6 + 3, word: 58 },
    { flex: 2, chrome: theme.spacing * 6, word: 58 },
  ],
};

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
  const stacked = useStackedRow(ROW.fixed, ROW.parts);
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
              flex={stacked ? undefined : 2}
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
