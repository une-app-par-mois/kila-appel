// Tous les textes de l'interface (CONV-03) : aucun texte en dur dans un écran. Un fichier par
// domaine, 300 lignes au plus chacun (décision du porteur du 2026-11-27), rassemblés ici.
import { accueil } from './accueil';
import { alertes } from './alertes';
import { appel } from './appel';
import { commun } from './commun';
import { creneaux } from './creneaux';
import { donnees } from './donnees';
import { effacement } from './effacement';
import { exportScreens } from './exports';
import { historique } from './historique';
import { importLabels } from './import';
import { membres } from './membres';
import { organisation } from './organisation';
import { rapport } from './rapport';
import { recuperation } from './recuperation';
import { relance } from './relance';
import { reprise } from './reprise';
import { stats } from './stats';

export type { LastBackup } from './donnees';
export type { PurgeCounts } from './effacement';
export type { MemberDeletionCounts } from './membres';
export type { GroupDeletionCounts, SeasonDeletionCounts } from './organisation';

export const labels = {
  ...commun,
  ...organisation,
  ...membres,
  ...importLabels,
  ...creneaux,
  ...appel,
  ...accueil,
  ...historique,
  ...donnees,
  ...recuperation,
  ...reprise,
  ...effacement,
  ...relance,
  ...stats,
  ...alertes,
  ...exportScreens,
  ...rapport,
} as const;
