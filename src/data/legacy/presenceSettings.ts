// Les 4 réglages de l'ancienne version repris dans Ki&La (ticket 108b, EX-44, ADR-010 point 6).
// Les autres clés (date de la dernière sauvegarde, invitation vue, dernier dossier) ne sont ni
// rendues ni écrites : `fichiers.dossier` peut porter un nom (ABS-04). Rien n'est journalisé.
// Bornes : celles de `settings` (EX-24, EX-25, EX-28), une seule source, `isValidSetting`.
import { decodeBool, decodeDouble } from '@/data/legacy/mmkvRead';
import {
  ALERT_THRESHOLD_DEFAULT,
  isValidSetting,
  REMINDER_DELAY_DEFAULT,
  RETENTION_DEFAULT,
  SETTING_KEYS,
} from '@/data/settingsRepo';

/** Clés MMKV de l'ancienne version. */
const PRESENCE_KEYS = {
  alertThreshold: 'fonctionnement.seuilAssiduite',
  retentionSeasons: 'donnees.conservationSaisons',
  reminderEnabled: 'fonctionnement.relanceActive',
  reminderDelayMin: 'fonctionnement.delaiRelanceMinutes',
} as const;

/** Les seules clés demandées au lecteur : aucune autre ne transite en mémoire. */
export const PRESENCE_SETTING_KEYS: ReadonlySet<string> = new Set(Object.values(PRESENCE_KEYS));

/** Défauts de l'ancienne version : ce que l'utilisateur voyait (relance activée). */
const PRESENCE_DEFAULTS = {
  alertThreshold: 3,
  retentionSeasons: 3,
  reminderEnabled: true,
  reminderDelayMin: 30,
} as const;

export type PresenceSettings = {
  alertThreshold: number;
  retentionSeasons: number;
  reminderEnabled: boolean;
  reminderDelayMin: number;
  /** Valeurs mal formées ou hors des bornes de Ki&La, remplacées (Q3 a). */
  corrections: number;
  /** Fichier illisible : défauts de l'ancienne version partout. */
  unreadable: boolean;
};

type Reading = { value: number; corrected: boolean };

/**
 * Nombre repris : absent, défaut de l'ancienne version ; mal formé, même défaut et une correction ;
 * hors des bornes de Ki&La (ex. conservation de 5 ou 10 saisons, CNIL), défaut de Ki&La et une
 * correction.
 */
const readNumber = (
  map: ReadonlyMap<string, Uint8Array>,
  presenceKey: string,
  kilaKey: string,
  presenceDefault: number,
  kilaDefault: number,
): Reading => {
  const raw = map.get(presenceKey);
  if (raw === undefined) return { value: presenceDefault, corrected: false };
  const value = decodeDouble(raw);
  if (value === null) return { value: presenceDefault, corrected: true };
  if (!isValidSetting(kilaKey, String(value))) return { value: kilaDefault, corrected: true };
  return { value, corrected: false };
};

/** Réglages de Ki&La tirés des paires du fichier MMKV (`null` : fichier illisible). */
export const presenceSettings = (map: ReadonlyMap<string, Uint8Array> | null): PresenceSettings => {
  if (map === null) return { ...PRESENCE_DEFAULTS, corrections: 0, unreadable: true };

  const threshold = readNumber(
    map,
    PRESENCE_KEYS.alertThreshold,
    SETTING_KEYS.alertThreshold,
    PRESENCE_DEFAULTS.alertThreshold,
    ALERT_THRESHOLD_DEFAULT,
  );
  const retention = readNumber(
    map,
    PRESENCE_KEYS.retentionSeasons,
    SETTING_KEYS.retentionSeasons,
    PRESENCE_DEFAULTS.retentionSeasons,
    RETENTION_DEFAULT,
  );
  const delay = readNumber(
    map,
    PRESENCE_KEYS.reminderDelayMin,
    SETTING_KEYS.reminderDelayMin,
    PRESENCE_DEFAULTS.reminderDelayMin,
    REMINDER_DELAY_DEFAULT,
  );
  const rawEnabled = map.get(PRESENCE_KEYS.reminderEnabled);
  const enabled = rawEnabled === undefined ? null : decodeBool(rawEnabled);
  const enabledCorrected = rawEnabled !== undefined && enabled === null;

  return {
    alertThreshold: threshold.value,
    retentionSeasons: retention.value,
    reminderEnabled: enabled ?? PRESENCE_DEFAULTS.reminderEnabled,
    reminderDelayMin: delay.value,
    corrections: [
      threshold.corrected,
      retention.corrected,
      delay.corrected,
      enabledCorrected,
    ].filter(Boolean).length,
    unreadable: false,
  };
};
