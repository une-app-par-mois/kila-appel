/**
 * @jest-environment node
 */
// Écran de démarrage d'Android 12+ (ticket 082, charte §2) : le symbole de l'icône sur fond Papier.
const { AndroidConfig } = require('expo/config-plugins');
const { setPaperColor, setSplashBackground } = require('./withSplashPaper');
const app = require('../app.json');
const jetons = require('../design/jetons.json');

const { papier } = jetons.couleurs;

describe('Plugin withSplashPaper (ticket 082)', () => {
  it('passe la couleur splashscreen_background au Papier', () => {
    const colors = {
      resources: { color: [{ $: { name: 'splashscreen_background' }, _: '#FFFFFF' }] },
    };
    expect(AndroidConfig.Colors.getColorsAsObject(setPaperColor(colors))).toEqual({
      splashscreen_background: papier,
    });
  });

  it('donne ce fond à l’écran de démarrage du système (API 31+)', () => {
    const group = { name: 'Theme.App.SplashScreen', parent: 'AppTheme' };
    const styles = {
      resources: {
        style: [
          {
            $: group,
            item: [{ $: { name: 'android:windowBackground' }, _: '@drawable/splashscreen_logo' }],
          },
        ],
      },
    };
    const item = setSplashBackground(styles).resources.style[0].item;
    expect(item).toContainEqual({
      $: { name: 'android:windowSplashScreenBackground', 'tools:targetApi': '31' },
      _: '@color/splashscreen_background',
    });
    expect(setSplashBackground(setSplashBackground(styles)).resources.style[0].item).toHaveLength(
      2,
    );
  });

  it('vise Theme.App.SplashScreen quel que soit son parent, sans style orphelin', () => {
    const styles = {
      resources: { style: [{ $: { name: 'Theme.App.SplashScreen', parent: 'Autre' }, item: [] }] },
    };
    const result = setSplashBackground(styles).resources.style;
    expect(result).toHaveLength(1);
    expect(result[0].item).toHaveLength(1);
  });

  it('lève une erreur claire si Theme.App.SplashScreen est absent', () => {
    const styles = { resources: { style: [{ $: { name: 'AppTheme' }, item: [] }] } };
    expect(() => setSplashBackground(styles)).toThrow(/Theme\.App\.SplashScreen/);
  });

  it('est déclaré dans app.json', () => {
    expect(app.expo.plugins).toContain('./plugins/withSplashPaper.js');
  });
});
