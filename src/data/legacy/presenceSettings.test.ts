// Ticket 108b, EX-44 : les 4 réglages de l'ancienne version, ramenés aux valeurs admises de Ki&La
// (EX-24, EX-25, EX-28). Fichiers MMKV fictifs.
import {
  type MmkvEntry,
  mmkvBool,
  mmkvDouble,
  mmkvFile,
  PRESENCE_SETTINGS_FILE,
} from '@/__fixtures__/mmkvFiles';
import { readMmkv } from '@/data/legacy/mmkvRead';
import { PRESENCE_SETTING_KEYS, presenceSettings } from '@/data/legacy/presenceSettings';

const CONSOLE_METHODS = ['log', 'info', 'warn', 'error', 'debug'] as const;
let spies: jest.SpyInstance[] = [];

beforeEach(() => {
  spies = CONSOLE_METHODS.map((m) => jest.spyOn(console, m).mockImplementation(() => undefined));
});
afterEach(() => {
  // ABS-04 : aucune valeur dans un journal.
  for (const spy of spies) {
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  }
});

const fromEntries = (entries: readonly MmkvEntry[]) =>
  presenceSettings(readMmkv(mmkvFile(entries), PRESENCE_SETTING_KEYS));

const PRESENCE_DEFAULTS = {
  alertThreshold: 3,
  retentionSeasons: 3,
  reminderEnabled: true,
  reminderDelayMin: 30,
};

describe('EX-44 presenceSettings', () => {
  it('EX-44 reprend les 4 réglages du fichier fictif, rien d’autre', () => {
    const settings = presenceSettings(readMmkv(PRESENCE_SETTINGS_FILE(), PRESENCE_SETTING_KEYS));
    expect(settings).toEqual({
      alertThreshold: 5,
      retentionSeasons: 2,
      reminderEnabled: false,
      reminderDelayMin: 45,
      corrections: 0,
      unreadable: false,
    });
    // ABS-04 : l'adresse du dernier dossier (qui peut porter un nom) n'est jamais rendue.
    expect(JSON.stringify(settings)).not.toContain('Martin');
  });

  it('EX-44 seules les 4 clés reprises sont lues : le dernier dossier ne transite pas', () => {
    const map = readMmkv(PRESENCE_SETTINGS_FILE(), PRESENCE_SETTING_KEYS);
    expect([...(map?.keys() ?? [])].sort()).toEqual([
      'donnees.conservationSaisons',
      'fonctionnement.delaiRelanceMinutes',
      'fonctionnement.relanceActive',
      'fonctionnement.seuilAssiduite',
    ]);
  });

  it('EX-44 relance lue 2 (MMKV la lirait vraie) : vraie, une correction', () => {
    const settings = fromEntries([['fonctionnement.relanceActive', Uint8Array.of(2)]]);
    expect(settings.reminderEnabled).toBe(true);
    expect(settings.corrections).toBe(1);
  });

  it('EX-44 clés absentes : défauts de l’ancienne version (relance activée), sans correction', () => {
    expect(fromEntries([])).toEqual({ ...PRESENCE_DEFAULTS, corrections: 0, unreadable: false });
  });

  it('EX-44 fichier illisible : défauts de l’ancienne version, aucune correction, illisible', () => {
    expect(presenceSettings(null)).toEqual({
      ...PRESENCE_DEFAULTS,
      corrections: 0,
      unreadable: true,
    });
  });

  it('EX-44 même clé écrite deux fois : la dernière valeur', () => {
    const settings = fromEntries([
      ['fonctionnement.delaiRelanceMinutes', mmkvDouble(10)],
      ['fonctionnement.delaiRelanceMinutes', mmkvDouble(60)],
    ]);
    expect(settings.reminderDelayMin).toBe(60);
  });

  it.each([5, 10])(
    'EX-24 conservation de %i saisons : ramenée à 3 (CNIL), une correction',
    (seasons) => {
      const settings = fromEntries([['donnees.conservationSaisons', mmkvDouble(seasons)]]);
      expect(settings.retentionSeasons).toBe(3);
      expect(settings.corrections).toBe(1);
    },
  );

  it.each([1, 11, 2.5, Number.NaN])('EX-25 seuil hors bornes (%p) : 3, une correction', (n) => {
    const settings = fromEntries([['fonctionnement.seuilAssiduite', mmkvDouble(n)]]);
    expect(settings.alertThreshold).toBe(3);
    expect(settings.corrections).toBe(1);
  });

  it.each([25, 0, 120])('EX-28 délai hors des valeurs (%i) : 30, une correction', (n) => {
    const settings = fromEntries([['fonctionnement.delaiRelanceMinutes', mmkvDouble(n)]]);
    expect(settings.reminderDelayMin).toBe(30);
    expect(settings.corrections).toBe(1);
  });

  it('EX-44 bornes de Ki&La admises telles quelles', () => {
    const settings = fromEntries([
      ['fonctionnement.seuilAssiduite', mmkvDouble(10)],
      ['donnees.conservationSaisons', mmkvDouble(1)],
      ['fonctionnement.delaiRelanceMinutes', mmkvDouble(10)],
    ]);
    expect(settings).toMatchObject({
      alertThreshold: 10,
      retentionSeasons: 1,
      reminderDelayMin: 10,
    });
    expect(settings.corrections).toBe(0);
  });

  it('EX-44 valeurs mal formées : traitées comme absentes, une correction chacune', () => {
    const settings = fromEntries([
      ['fonctionnement.seuilAssiduite', mmkvBool(true)],
      ['donnees.conservationSaisons', Uint8Array.of(1, 2, 3)],
      ['fonctionnement.relanceActive', Uint8Array.of(2)],
      ['fonctionnement.delaiRelanceMinutes', mmkvDouble(45).slice(0, 7)],
    ]);
    expect(settings).toEqual({ ...PRESENCE_DEFAULTS, corrections: 4, unreadable: false });
  });

  it('EX-44 plusieurs corrections se cumulent', () => {
    const settings = fromEntries([
      ['fonctionnement.seuilAssiduite', mmkvDouble(15)],
      ['donnees.conservationSaisons', mmkvDouble(10)],
      ['fonctionnement.relanceActive', mmkvBool(true)],
    ]);
    expect(settings.corrections).toBe(2);
    expect(settings.reminderEnabled).toBe(true);
  });
});
