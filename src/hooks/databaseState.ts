// États de l'ouverture de la base (src/hooks/useDatabase.ts), à part pour garder ce fichier sous
// 300 lignes (ticket 111h). EX-22, EX-44.
import type { Db } from '@/data/db';
import type { UpgradeCause } from '@/data/legacy/presenceUpgradeFiles';
import type { OpenFailure } from '@/data/open';
import type { StartupUpgrade } from '@/hooks/startupUpgrade';

/**
 * Ouverture en cours, base prête, ou échec et sa cause (`pending` : nouvel essai en cours ;
 * `resetFailed` : le dernier effacement de « Repartir de zéro » n'a pas abouti).
 */
export type DatabaseState =
  | { status: 'opening' }
  /**
   * Reprise de l'ancienne version en cours, puis son échec (rien n'est ouvert) ; `pending` :
   * « Commencer sans les anciennes données » en cours.
   */
  | { status: 'upgrading' }
  | { status: 'upgradeFailed'; cause: UpgradeCause; pending: boolean }
  /** `upgrade` : issue de la reprise, après l'ouverture du démarrage ou « Réessayer ». */
  | { status: 'ready'; db: Db; upgrade?: StartupUpgrade }
  | { status: 'failed'; cause: OpenFailure; pending: boolean; resetFailed: boolean }
  /**
   * Ticket 014f : la recopie d'une sauvegarde a échoué après l'effacement de la base abîmée. La
   * base neuve, vide, est ouverte mais pas publiée (`pending` : nouvelle recopie en cours).
   */
  | { status: 'restoreFailed'; db: Db; pending: boolean }
  /**
   * Base abîmée effacée, mais la base neuve ne s'ouvre pas (réponse 1 du porteur du 2026-11-27) :
   * après « Repartir de zéro » (`startOver`) ou une restauration (`restore`). « Réessayer » rouvre
   * une base neuve ; jamais « rien n'a été effacé ».
   */
  | { status: 'erased'; after: ErasedBy; pending: boolean };

export type ErasedBy = 'startOver' | 'restore';

/**
 * Issue de `replaceDamagedDatabase` ; `filled` : base remplie, à publier par
 * `publishRestoredDatabase` ; `ignored` : rien n'a été fait (garde).
 */
export type ReplaceResult = 'filled' | 'restoreFailed' | 'resetFailed' | 'openFailed' | 'ignored';
