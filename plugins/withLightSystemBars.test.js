/**
 * @jest-environment node
 */
// Barres système lisibles sur le fond Papier (ticket 083) : icônes sombres sur le thème de l'appli.
const { setLightSystemBars } = require('./withLightSystemBars');
const app = require('../app.json');

const appTheme = (items, parent = 'Theme.AppCompat.DayNight.NoActionBar') => ({
  resources: {
    style: [
      { $: { name: 'AppTheme', parent }, item: items },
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

  it.each([
    ['android:enforceNavigationBarContrast', 'true', '29', 'false'],
    ['android:windowLightNavigationBar', 'false', '27', 'true'],
  ])('remplace %s déjà présent sans targetApi par la valeur décidée', (name, old, api, value) => {
    const before = appTheme([{ $: { name }, _: old }]);
    const same = itemsOf(setLightSystemBars(before)).filter((i) => i.$.name === name);
    expect(same).toEqual([{ $: { name, 'tools:targetApi': api }, _: value }]);
  });

  it('vise AppTheme quel que soit son parent, sans créer de style orphelin', () => {
    const styles = setLightSystemBars(appTheme([], 'Theme.AppCompat.Light.NoActionBar'));
    expect(styles.resources.style).toHaveLength(2);
    expect(itemsOf(styles)).toHaveLength(3);
  });

  it('lève une erreur claire si AppTheme est absent', () => {
    const styles = { resources: { style: [{ $: { name: 'Autre' }, item: [] }] } };
    expect(() => setLightSystemBars(styles)).toThrow(/AppTheme/);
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
