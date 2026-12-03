// Durée et horaire d'un créneau (EX-07) : domaine pur. La plage (1 min à 24 h) est vérifiée par
// validateSlot ; l'affichage de la durée est dans les libellés (« 1 h 30 »).

/**
 * Durée tapée en minutes, 1 à 4 chiffres (« 90 ») ; `null` sinon (ticket 090, aucune forme « h »).
 * Les espaces autour sont retirées (pavé numérique, collage) ; « 9 0 » reste refusé.
 */
export const parseDuration = (text: string): number | null => {
  const value = text.trim();
  return /^\d{1,4}$/.test(value) ? Number(value) : null;
};

/** Heure de fin HH:MM ; après minuit, l'heure du lendemain (« 23:30 » + 60 → « 00:30 »). */
export const endTime = (start: string, durationMin: number): string => {
  const total = (Number(start.slice(0, 2)) * 60 + Number(start.slice(3, 5)) + durationMin) % 1440;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};
