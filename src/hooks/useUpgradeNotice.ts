// Message « Vos données ont été reprises » (ticket 111d, EX-44 ; maquette `reprise-reussie`).
// Une seule fois par reprise : un drapeau **en mémoire**, jamais un réglage écrit (ABS-03). Le layout
// racine le propose une fois la pile montée, pour une reprise `done` ou `resumed` seulement (jamais
// `empty`, ni un `resumed` vide : une ancienne base vide mène à Bienvenue, comme une installation neuve) ; « Continuer »
// ou « Faire une sauvegarde » le consomme. Un nouveau lancement n'a plus de reprise à annoncer : la
// reprise finie, l'ancienne base et le témoin sont effacés. Ticket 111n : « Reprendre les anciennes
// données » le propose aussi après sa réussite (`offerResumeNotice`), sans le drapeau du démarrage.
import { useMemo, useState } from 'react';
import { countData } from '@/data/dataCounts';
import type { Corrections } from '@/data/legacy/presenceClean';
import { isEmpty } from '@/data/legacy/presenceUpgrade';
import type { StartupUpgrade } from '@/hooks/startupUpgrade';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';

// Vrai dès que le message a été proposé : `ready` peut revenir avec la même issue (« Réessayer »
// de l'écran de récupération), sans le rouvrir.
let offered = false;
// Corrections de la reprise à annoncer, jusqu'à « Continuer » ou « Faire une sauvegarde ».
let pending: Corrections | null = null;

/** Vrai si le message est à ouvrir maintenant (une seule fois, `done` ou `resumed`). */
export const offerUpgradeNotice = (upgrade: StartupUpgrade | undefined): boolean => {
  if (offered || upgrade === undefined) return false;
  if (upgrade.status !== 'done' && upgrade.status !== 'resumed') return false;
  // Un `resumed` sans aucune ligne est une reprise vide finie après une interruption : comme `empty`.
  if (isEmpty(upgrade.summary.counts)) return false;
  offered = true;
  pending = upgrade.summary.corrections;
  return true;
};

/**
 * Ticket 111n : message à ouvrir après une reprise réussie depuis Paramètres, avec ses
 * corrections. Indépendant du drapeau `offered` du démarrage ; l'écran le propose à chaque réussite.
 */
export const offerResumeNotice = (corrections: Corrections): void => {
  pending = corrections;
};

/** « Continuer » ou « Faire une sauvegarde » : le message ne s'affichera plus. */
export const consumeUpgradeNotice = (): void => {
  pending = null;
};

/** Tests seulement : un nouveau lancement de l'appli. */
export const resetUpgradeNoticeForTests = (): void => {
  offered = false;
  pending = null;
};

/**
 * État du message : `due` faux si rien n'est à annoncer (lien profond, message déjà vu) ; comptes
 * d'EX-20 lus dans la base (null tant qu'ils ne sont pas lus, ou si la lecture échoue) ; `settled` :
 * lecture finie, réussie ou non.
 */
export const useUpgradeNotice = () => {
  // Lu une fois à l'ouverture : l'écran garde son contenu jusqu'à ce qu'il soit quitté.
  const [corrections] = useState(() => pending);
  const db = useDatabase();
  const load = useMemo(
    () => (corrections === null || db === null ? null : () => countData(db)),
    [corrections, db],
  );
  const { value, loaded, loadFailed } = useLoaded(load, 'UPGRADE_NOTICE_LOAD_FAILED');
  return { due: corrections !== null, corrections, counts: value, settled: loaded || loadFailed };
};
