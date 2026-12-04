// Page légale (ticket 095, maquette du 093, EX-40, EX-41, EX-43) : Confidentialité, Conditions
// d'utilisation ou Mentions légales, lisible hors ligne. Texte de src/config/legal/ (094), date de
// version, puis le lien « Lire la version en ligne » qui ouvre le navigateur du système
// (décision datée du porteur du 2026-12-03, ABS-01) et l'adresse en clair pour la noter. Le modèle
// d'information des familles n'a pas de page dans l'appli (CONFORMITE) ; un paramètre inconnu
// affiche « introuvable », comme licences/[index].tsx.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { legalNotice } from '@/config/legal/legalNotice';
import { privacy } from '@/config/legal/privacy';
import { pageUrl } from '@/config/legal/site';
import { terms } from '@/config/legal/terms';
import type { LegalDocument } from '@/config/legal/types';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { openOnlinePage } from '@/data/openLink';
import { toDisplayDate } from '@/domain/formats';
import { Card } from '@/ui/Card';
import { LegalText } from '@/ui/LegalText';
import { Screen } from '@/ui/Screen';

const l = labels.legal;
const s = labels.settings;

/** Pages de l'appli, par paramètre d'adresse ; titre de l'écran comme la ligne de Paramètres. */
const PAGES = new Map<string, { title: string; document: LegalDocument }>([
  ['privacy', { title: s.privacy, document: privacy }],
  ['terms', { title: s.terms, document: terms }],
  ['notice', { title: s.notice, document: legalNotice }],
]);

export default function LegalPage() {
  const router = useRouter();
  const param = useLocalSearchParams<{ doc: string }>().doc;
  const page = param === undefined ? undefined : PAGES.get(param);
  const [openFailed, setOpenFailed] = useState(false);
  // F6 (revue du 095) : un appui est ignoré tant que le précédent n'a pas eu de réponse.
  const opening = useRef(false);
  const openOnline = async (document: LegalDocument) => {
    if (opening.current) return;
    opening.current = true;
    setOpenFailed(false);
    const opened = await openOnlinePage(document.id);
    opening.current = false;
    setOpenFailed(!opened);
  };
  return (
    <Screen
      title={page?.title ?? s.about}
      subtitle={
        page && (
          <Text style={styles.version}>{l.version(toDisplayDate(page.document.version))}</Text>
        )
      }
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/parametres'))}
      error={page ? undefined : labels.errors.NOT_FOUND}
    >
      {page && (
        <>
          <Card>
            <LegalText document={page.document} />
          </Card>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={l.linkAccessibility}
            onPress={() => openOnline(page.document)}
            style={styles.link}
          >
            <Text style={styles.linkText}>{l.onlineLink}</Text>
            <Text style={styles.hint}>{l.opensInBrowser}</Text>
          </Pressable>
          {/* F1 (revue du 095) : hors du lien, lue seule par TalkBack ; même rendu qu'avant. */}
          <Text style={styles.address}>{pageUrl(page.document.id).replace(/^https:\/\//, '')}</Text>
          {openFailed && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.failed}>
              {l.openFailed}
            </Text>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginBottom: theme.spacing * 3,
  },
  link: {
    minHeight: theme.minTouchTarget,
    justifyContent: 'center',
    marginTop: theme.spacing * 3,
  },
  linkText: {
    fontFamily: theme.fonts.textSemi,
    fontSize: 16,
    color: theme.colors.encre,
    textDecorationLine: 'underline',
  },
  hint: { fontFamily: theme.fonts.text, fontSize: 14, color: theme.colors.texteSecondaire },
  address: {
    fontFamily: theme.fonts.digits,
    fontSize: 14,
    color: theme.colors.texteSecondaire,
    marginBottom: theme.spacing * 3,
  },
  failed: { fontFamily: theme.fonts.textSemi, fontSize: 14, color: theme.colors.marge },
});
