// Retrait d'un membre d'un groupe (maquette, EX-04) : écran entier sur Papier, date « à partir du »
// modifiable (premier jour sans lui), ce qui est gardé, « Annuler » sur un tiers et l'action sur
// deux tiers. L'action ne part qu'une fois à la fois ; l'erreur reste sous le champ. Date au pavé
// numérique, « / » ajoutés (089, RM-04).
import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { parseDisplayDate, toDisplayDate } from '@/domain/formats';
import { Card } from '@/ui/Card';
import { DuoRow, SCREEN_SIDES } from '@/ui/DuoRow';
import { errorMessage } from '@/ui/errorMessage';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';

const t = labels.withdrawal;
// Rangée de boutons en grande taille de texte (NF-06, tickets 089 et 091a ; « Annule / r » vu à
// 2,0 au 087) : un tiers et deux tiers, deux moitiés, puis l'un sous l'autre (`DuoRow`). La rangée
// est hors de la carte : seuls les retraits de l'écran sont fixes. À 411 dp : moitiés au-delà du
// texte 1,64, empilée au-delà de 2,46 ; en 2,0, empilée sous 358 dp.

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
          <DuoRow
            testID="withdraw-actions"
            fixed={SCREEN_SIDES}
            secondary={{ label: t.cancel, onPress: onCancel, disabled: busy }}
            primary={{ label: t.confirm, disabled: busy, onPress: () => void confirm() }}
          />
        </Screen>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  note: { fontFamily: theme.fonts.text, fontSize: 14, color: theme.colors.texteSecondaire },
});
