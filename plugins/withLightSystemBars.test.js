/**
 * @jest-environment node
 */
// Barres système lisibles sur le fond Papier (ticket 083) : icônes sombres sur le thème de l'appli.
const { setLightSystemBars } = require('./withLightSystemBars');
const app = require('../app.json');

const appTheme = (items) => ({
  resources: {
    style: [
      { $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' }, item: items },
      { $: { name: 'Theme.App.SplashScreen', parent: 'AppTheme' }, item: [] },
    ],
  },
});

const itemsOf = (styles) => styles.resources.style.find((s) => s.$.name === 'AppTheme').item;

describe('Plugin withLightSystemBars (ticket 083)', () => {
  it('pose les icônes sombres des deux barres sur AppTheme', () => {
    const items = itemsOf(setLightSystemBars(appTheme([])));
    expect(items).toContainEqual({ $: { name: 'android:windowLightStatusBar' }, _: 'true' });
    expect(items).toContainEqual({
      $: { name: 'android:windowLightNavigationBar', 'tools:targetApi': '27' },
      _: 'true',
    });
  });

  it('empêche React Native de repasser la barre de navigation en clair (thème système sombre)', () => {
    const items = itemsOf(setLightSystemBars(appTheme([])));
    expect(items).toContainEqual({
      $: { name: 'android:enforceNavigationBarContrast', 'tools:targetApi': '29' },
      _: 'false',
    });
  });

  it('remplace une valeur existante sans doublon', () => {
    const before = appTheme([{ $: { name: 'android:windowLightStatusBar' }, _: 'false' }]);
    const items = itemsOf(setLightSystemBars(before));
    const status = items.filter((i) => i.$.name === 'android:windowLightStatusBar');
    expect(status).toEqual([{ $: { name: 'android:windowLightStatusBar' }, _: 'true' }]);
  });

  it('donne le même résultat appliqué deux fois', () => {
    const once = setLightSystemBars(appTheme([]));
    const twice = setLightSystemBars(setLightSystemBars(appTheme([])));
    expect(twice).toEqual(once);
    expect(itemsOf(twice)).toHaveLength(3);
  });

  it('ne touche pas au thème de l’écran de démarrage', () => {
    const splash = setLightSystemBars(appTheme([])).resources.style[1];
    expect(splash.item).toEqual([]);
  });

  it('est déclaré dans app.json', () => {
    expect(app.expo.plugins).toContain('./plugins/withLightSystemBars.js');
  });
});
