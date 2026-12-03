// Barres système lisibles (ticket 083) : l'appli est en thème clair seul, bord à bord. Sans
// réglage, Android dessine les icônes de la barre d'état et de la barre de navigation en clair,
// invisibles sur le fond Papier. Ce plugin les demande sombres sur le thème de l'appli (AppTheme),
// sans dépendance, selon la décision du porteur du 2026-12-03. Déclaré en dernier dans app.json,
// à côté de withSplashPaper : aucun autre plugin du projet ne règle ces attributs, l'ordre est libre.
const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

const APP_THEME = { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' };

// windowLightNavigationBar n'existe qu'à partir de l'API 27, ignoré avant.
const LIGHT_BARS = [
  { name: 'android:windowLightStatusBar' },
  { name: 'android:windowLightNavigationBar', targetApi: '27' },
];

/** Pose les deux attributs à `true` sur AppTheme ; une valeur existante est remplacée. */
const setLightSystemBars = (styles) =>
  LIGHT_BARS.reduce(
    (current, { name, targetApi }) =>
      AndroidConfig.Styles.assignStylesValue(current, {
        add: true,
        name,
        value: 'true',
        targetApi,
        parent: APP_THEME,
      }),
    styles,
  );

const withLightSystemBars = (config) =>
  withAndroidStyles(config, (modConfig) => {
    modConfig.modResults = setLightSystemBars(modConfig.modResults);
    return modConfig;
  });

module.exports = withLightSystemBars;
module.exports.setLightSystemBars = setLightSystemBars;
