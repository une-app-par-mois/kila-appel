// Réglages communs des tests (008b). Le détecteur de geste de gesture-handler laisse sous Jest une
// mise à jour en cours après le démontage, qui déborde sur le test suivant (« overlapping act ») ;
// le glisser ne se joue pas dans Jest : le détecteur rend ses enfants tels quels. L'ordre des
// contacts reste testé par les actions d'accessibilité de la poignée ; le glisser, sur appareil.
jest.mock('react-native-gesture-handler', () => ({
  ...jest.requireActual('react-native-gesture-handler'),
  GestureDetector: ({ children }) => children,
}));

// Relance (ticket 028c) : le layout racine écoute l'appui sur une relance et les restaurations
// retirent les relances affichées. L'imitation automatique de jest-expo rend `undefined` (pas
// d'abonnement à retirer, pas de liste) : chaque test passe par l'imitation en mémoire, qu'un
// fichier peut remplacer par son propre `jest.mock`.
jest.mock('expo-notifications', () =>
  require('./src/__fixtures__/expoModules').fakeNotifications(),
);

// Clavier (ticket 087) : simulation publiée par react-native-keyboard-controller (Jest n'a ni
// clavier ni module natif) ; `KeyboardAwareScrollView` y devient un `ScrollView`.
jest.mock('react-native-keyboard-controller', () =>
  require('react-native-keyboard-controller/jest'),
);

// Reprise de l'ancienne version (ticket 110b) : passée avant l'ouverture de la base, elle rend
// `none` pour les tests qui montent le layout (aucune ancienne base). Les tests de la reprise
// prennent la vraie par `jest.unmock`, ou injectent la leur dans `useDatabaseState`.
// Seule la reprise est remplacée : le reste du module est le vrai (contradicteur du 110b).
// Ticket 111l : la mise de côté de la copie de secours, faite avant tout effacement de `kila.db`,
// rend aussi `none` (aucune copie) ; les tests qui imitent `@/data/expoDb` en partie ne peuvent pas
// passer par le vrai adaptateur. Ses tests le prennent par `jest.unmock`.
jest.mock('./src/data/legacy/expoLegacyFiles', () => ({
  ...jest.requireActual('./src/data/legacy/expoLegacyFiles'),
  expoUpgradePresence: jest.fn(async () => ({ status: 'none' })),
  expoSetAsideSafety: jest.fn(async () => 'none'),
}));
// Tout effacer (ticket 111i) efface aussi les fichiers de l'ancienne version, dans le dossier des
// bases d'expo-sqlite. L'imitation de jest-expo y rend « mock », refusé (chemin non absolu) : un
// dossier absolu fictif, jamais créé, où rien n'existe ni n'est effacé. Un fichier de test peut le
// remplacer par son propre `jest.mock('expo-sqlite', …)`.
jest.mock('expo-sqlite', () => ({
  ...jest.requireActual('expo-sqlite'),
  defaultDatabaseDirectory: '/kila-tests-sans-fichier/SQLite',
}));
