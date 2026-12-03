// Barres système lisibles (ticket 083) : l'appli est en thème clair seul, bord à bord. Sans
// réglage, Android dessine les icônes de la barre d'état et de la barre de navigation en clair,
// invisibles sur le fond Papier. Ce plugin les demande sombres sur le thème de l'appli (AppTheme),
// sans dépendance, selon la décision du porteur du 2026-12-03. Déclaré en dernier dans app.json,
// à côté de withSplashPaper : aucun autre plugin du projet ne règle ces attributs, l'ordre est libre.
const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

// Visé par son nom seul, comme Expo (SystemBars) : un autre parent ne crée pas de style orphelin.
const APP_THEME = AndroidConfig.Styles.getAppThemeGroup();

// windowLightNavigationBar n'existe qu'à partir de l'API 27, ignoré avant.
// enforceNavigationBarContrast à false (API 29) : sinon, en bord à bord, React Native repasse la
// barre de navigation en icônes claires quand le système est en thème sombre
// (WindowUtil.enableEdgeToEdge), sur un voile gris. L'appli n'a qu'un thème clair : le thème garde
// le dernier mot. Décision du porteur du 2026-12-03 (option 1 de la fiche 083).
const BAR_ITEMS = [
  { name: 'android:windowLightStatusBar', value: 'true' },
  { name: 'android:windowLightNavigationBar', value: 'true', targetApi: '27' },
  { name: 'android:enforceNavigationBarContrast', value: 'false', targetApi: '29' },
];

/** Pose les attributs des barres sur AppTheme ; une valeur existante est remplacée. */
const setLightSystemBars = (styles) => {
  if (!AndroidConfig.Styles.getStyleParent(styles, APP_THEME)) {
    throw new Error('withLightSystemBars : thème AppTheme absent de styles.xml');
  }
  return BAR_ITEMS.reduce(
    (current, { name, value, targetApi }) =>
      AndroidConfig.Styles.assignStylesValue(current, {
        add: true,
        name,
        value,
        targetApi,
        parent: APP_THEME,
      }),
    styles,
  );
};

const withLightSystemBars = (config) =>
  withAndroidStyles(config, (modConfig) => {
    modConfig.modResults = setLightSystemBars(modConfig.modResults);
    return modConfig;
  });

module.exports = withLightSystemBars;
module.exports.setLightSystemBars = setLightSystemBars;
