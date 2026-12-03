// Écran de démarrage d'Android 12+ (ticket 082, charte §2) : le système y montre l'icône de
// l'appli ; sans réglage, sur fond blanc. Ce plugin lui donne le fond Papier, sans dépendance :
// la clé `splash` d'app.json n'est lue que par expo-splash-screen, absent du projet.
const { AndroidConfig, withAndroidColors, withAndroidStyles } = require('expo/config-plugins');
const jetons = require('../design/jetons.json');

const COLOR = 'splashscreen_background';
// Visé par son nom seul : un autre parent ne crée pas de style orphelin (ticket 083).
const SPLASH_THEME = { name: 'Theme.App.SplashScreen' };

/** Couleur `splashscreen_background` (fond du modèle d'Expo) au Papier. */
const setPaperColor = (colors) =>
  AndroidConfig.Colors.assignColorValue(colors, { name: COLOR, value: jetons.couleurs.papier });

/** Fond de l'écran de démarrage du système, attribut ignoré avant l'API 31. */
const setSplashBackground = (styles) => {
  if (!AndroidConfig.Styles.getStyleParent(styles, SPLASH_THEME)) {
    throw new Error('withSplashPaper : thème Theme.App.SplashScreen absent de styles.xml');
  }
  return AndroidConfig.Styles.assignStylesValue(styles, {
    add: true,
    name: 'android:windowSplashScreenBackground',
    value: `@color/${COLOR}`,
    targetApi: '31',
    parent: SPLASH_THEME,
  });
};

const withSplashPaper = (config) => {
  const withColor = withAndroidColors(config, (modConfig) => {
    modConfig.modResults = setPaperColor(modConfig.modResults);
    return modConfig;
  });
  return withAndroidStyles(withColor, (modConfig) => {
    modConfig.modResults = setSplashBackground(modConfig.modResults);
    return modConfig;
  });
};

module.exports = withSplashPaper;
module.exports.setPaperColor = setPaperColor;
module.exports.setSplashBackground = setSplashBackground;
