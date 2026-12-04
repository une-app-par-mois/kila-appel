// Licences (maquette, EX-42) : registres générés, embarqués, lisibles hors ligne. Deux sections
// (ticket 097) : « Appli » (scripts/licences.js) et « Bibliothèques Android »
// (scripts/licences-natives.js).
import { useRouter } from 'expo-router';
import { labels } from '@/config/libelles';
import registry from '@/config/licences.json';
import natives from '@/config/licences-natives.json';
import { Card } from '@/ui/Card';
import { ListRow } from '@/ui/ListRow';
import { Screen, Section } from '@/ui/Screen';

const t = labels.licences;

export default function Licences() {
  const router = useRouter();
  return (
    <Screen
      title={t.title}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    >
      <Section title={t.appSection} />
      <Card>
        {registry.map((entry, index) => (
          <ListRow
            key={`${entry.name}@${entry.version}`}
            title={entry.name}
            subtitle={t.subtitle(entry)}
            onPress={() => router.push(`/licences/${index}`)}
          />
        ))}
        <ListRow title={t.generated} chevron={false} />
      </Card>
      <Section title={t.nativeSection} />
      <Card>
        {natives.libraries.map((library, index) => (
          <ListRow
            key={`${library.name}@${library.version}`}
            title={library.name}
            subtitle={t.nativeSubtitle(library)}
            onPress={() => router.push(`/licences/android-${index}`)}
          />
        ))}
        <ListRow title={t.nativeGenerated} chevron={false} />
      </Card>
    </Screen>
  );
}
