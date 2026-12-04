// Règles pures de l'adaptateur des relances (ticket 111, sorties de expoNotifications.ts pour la
// limite de 300 lignes). Ce fichier n'importe pas expo-notifications (ABS-01, SEC-03) : il ne lit
// que des valeurs déjà rendues par le module, sans se fier à leur type (CONV-14).
import { isIsoDate } from '@/domain/formats';
import type { IsoDate } from '@/domain/occurrences';
import { isId } from '@/domain/validation';

/** Séance visée par une relance : seules données portées par la notification (SEC-12). */
export type ReminderTarget = { slotId: number; date: IsoDate };

/**
 * EX-29 (ticket 029) : état affiché par le réglage. « blocked » : refusée sans nouvelle demande
 * possible, ou canal `relances` coupé (111) ; « unknown » : lecture en échec (journalisée), le
 * réglage suit alors la préférence.
 */
export type PermissionState = 'granted' | 'undetermined' | 'denied' | 'blocked' | 'unknown';

/** Requête d'une notification telle que le module la rend, lue sans se fier à son type. */
type NotificationRequest = { identifier: string; content: { data?: unknown }; trigger?: unknown };

/** Identifiant d'une relance de Ki&La, tel que `scheduleReminders` l'écrit. */
export const reminderIdOf = (t: ReminderTarget): string => `relance-${t.slotId}-${t.date}`;

/**
 * CONV-14 : cible lue dans les données d'une notification, validée ; sinon null. Une relance de la
 * 1.1.3 (`{ type, creneauId, date }`, 111) n'a pas de `slotId` : null.
 */
export const targetOf = (request: NotificationRequest): ReminderTarget | null => {
  const data = request.content.data ?? {};
  const { slotId, date } = data as { slotId?: unknown; date?: unknown };
  if (typeof slotId !== 'number' || !isId(slotId)) return null;
  if (typeof date !== 'string' || !isIsoDate(date)) return null;
  return { slotId, date };
};

/**
 * SEC-12 (revue du 028c) : seule une relance programmée par l'appli compte. Une appli tierce peut
 * lancer l'activité avec une fausse notification push : déclencheur `push` refusé, et identifiant
 * exigé tel que `scheduleReminders` l'écrit (une relance de la 1.1.3, à identifiant UUID, est
 * refusée aussi, 111).
 */
export const targetOfTapped = (request: NotificationRequest): ReminderTarget | null => {
  const trigger = request.trigger as { type?: unknown } | null | undefined;
  if (trigger?.type === 'push') return null;
  const target = targetOf(request);
  if (target === null || request.identifier !== reminderIdOf(target)) return null;
  return target;
};

/**
 * EX-29 : état de la permission lue (jamais demandée). Canal `relances` coupé par l'encadrant
 * (décision du porteur du 2026-12-04, 111) : « blocked », comme un refus que seuls les réglages du
 * téléphone lèvent ; le réglage affiche le bandeau existant.
 */
export const permissionStateOf = (
  permission: { granted: boolean; canAskAgain: boolean; status: string },
  channelOff: boolean,
): PermissionState => {
  if (permission.granted) return channelOff ? 'blocked' : 'granted';
  if (permission.status === 'undetermined') return 'undetermined';
  return permission.canAskAgain ? 'denied' : 'blocked';
};
