// Texte d'un document légal (ticket 095, EX-40, EX-41, EX-43) : rendu en `Text` seulement, aucune
// WebView ni HTML. Titres de section lus comme titres (NF-06) ; listes à puces ; le texte passe à
// la ligne entre les mots, en grande taille de texte comprise (NF-05).
import { StyleSheet, Text, View } from 'react-native';
import type { LegalBlock, LegalDocument } from '@/config/legal/types';
import { labels } from '@/config/libelles';
import { theme } from '@/config/theme';
import { Section } from '@/ui/Screen';

/** Clé d'un bloc : son texte, unique dans une section écrite à la main. */
const blockKey = (block: LegalBlock) =>
  block.kind === 'paragraph' ? block.text : block.items.join('\n');

const Block = ({ block }: { block: LegalBlock }) =>
  block.kind === 'paragraph' ? (
    <Text style={styles.text}>{block.text}</Text>
  ) : (
    <View style={styles.list}>
      {block.items.map((item) => (
        <Text key={item} style={styles.item}>
          {labels.legal.bullet(item)}
        </Text>
      ))}
    </View>
  );

export const LegalText = ({ document }: { document: LegalDocument }) => (
  <>
    {document.sections.map((section) => (
      <View key={section.title}>
        <Section title={section.title} />
        {section.blocks.map((block) => (
          <Block key={blockKey(block)} block={block} />
        ))}
      </View>
    ))}
  </>
);

const styles = StyleSheet.create({
  text: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    color: theme.colors.texte,
    marginBottom: theme.spacing * 2,
  },
  list: { marginBottom: theme.spacing },
  item: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    color: theme.colors.texte,
    marginBottom: theme.spacing,
  },
});
