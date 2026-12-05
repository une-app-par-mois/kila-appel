// Ticket 114 (ABS-06, ABS-08, EX-44, EX-45) : textes de la reprise de l'ancienne version, décidés
// par le porteur le 2026-12-04 et relus mot à mot. Texte exact (`toEqual`) : tout mot ajouté, retiré
// ou changé dans ces sections fait échouer le test, et se relit avant d'être accepté.
// Ticket 111p (ABS-08, EX-44, ADR-010) : « Reprendre » et cas `kept`, textes du porteur du 2026-12-04
// et du 2026-12-05.
import { familyNotice } from './familyNotice';
import { legalNotice } from './legalNotice';
import { privacy } from './privacy';
import { terms } from './terms';
import { documentText, type LegalDocument, type LegalSection, paragraph } from './types';

const documents: LegalDocument[] = [privacy, terms, legalNotice, familyNotice];

const section = (doc: LegalDocument, title: string): LegalSection | undefined =>
  doc.sections.find((s) => s.title === title);

const REPRISE = 'La mise à jour depuis l’ancienne version';
const IPHONE = 'L’ancienne version sur iPhone';

describe('114 EX-44 EX-45 ABS-08 section « La mise à jour depuis l’ancienne version »', () => {
  it('placée après « Combien de temps », suivie de la section sur l’iPhone', () => {
    const titles = privacy.sections.map((s) => s.title);
    const index = titles.indexOf('Combien de temps');
    expect(titles.slice(index + 1, index + 3)).toEqual([REPRISE, IPHONE]);
  });

  it('texte exact décidé par le porteur', () => {
    expect(section(privacy, REPRISE)?.blocks).toEqual([
      paragraph(
        'Ki&La 2.0.0 remplace l’application « presence » 1.1.x, du même éditeur. Au premier lancement après la mise à jour, elle reprend sur le téléphone les données de l’ancienne version, sans rien envoyer.',
      ),
      paragraph(
        'Elle fait d’abord une copie de secours de l’ancienne base dans son espace privé, puis convertit les données et vérifie le résultat. L’ancienne base est effacée dès que la reprise est vérifiée.',
      ),
      paragraph(
        'Sont repris : les membres, les contacts d’urgence, les saisons, les groupes, les créneaux, les séances, les présences, les commentaires de séance, les alertes traitées, et quatre réglages (seuil d’alerte, durée de conservation, relance et son délai). Ne sont pas repris : le lieu et le nom de chaque séance, la date de la dernière sauvegarde, le dernier dossier choisi et des données techniques. Ils restent seulement dans la copie de secours, ou dans l’ancienne base mise de côté ou restée à côté des données de Ki&La, et dans le fichier de réglages de l’ancienne version, jusqu’à leur effacement.',
      ),
      paragraph(
        'La copie de secours est effacée au premier de ces événements : votre première sauvegarde réussie dans Ki&La ; une suppression (membre, groupe, créneau, contact d’urgence, saison, séance, présence, retrait d’un membre d’un groupe, purge) ; une modification d’un membre ou d’un contact d’urgence (nom, prénom, date de naissance, téléphone) ou d’une présence ; une restauration, sauf dans les cas où elle est mise de côté, décrits ci-dessous ; « Tout effacer ». Le fichier de réglages de l’ancienne version est effacé en même temps, sauf si une ancienne base non reprise est encore là : il est alors gardé pour elle jusqu’à sa reprise ou « Tout effacer ». Dans un cas rare où la copie de secours et l’ancienne base ne concordent pas après une interruption, la copie est gardée jusqu’à « Tout effacer ».',
      ),
      paragraph(
        'L’ancienne base est mise de côté, intacte, dans l’espace privé de l’application, dans ces cas : elle ne peut pas être reprise et vous choisissez « Commencer sans les anciennes données » ; elle ne peut pas être reprise et vous restaurez une sauvegarde à la place ; la base de Ki&La est abîmée et vous choisissez « Repartir de zéro » ou restaurez une sauvegarde : c’est alors la copie de secours qui est mise de côté. La copie de secours est aussi mise de côté, au lieu d’être effacée, après une restauration depuis l’écran « Reprise impossible » si l’ancienne base a déjà disparu. Si une ancienne base est déjà mise de côté, la copie de secours, qui en est un doublon, est effacée.',
      ),
      paragraph(
        'Tant qu’elle existe, ou tant que l’ancienne base est restée à côté des données de Ki&La, « Reprendre les anciennes données », dans les Paramètres, permet de réessayer. Elle est effacée par « Tout effacer ». Après une reprise réussie depuis « Reprendre les anciennes données », l’ancienne base reprise devient la copie de secours et suit la même règle d’effacement. Si ce changement échoue, elle reste en place jusqu’à un nouvel essai ou « Tout effacer ».',
      ),
      paragraph(
        'Les relances programmées par l’ancienne version sont annulées et remplacées par celles de Ki&La.',
      ),
      paragraph(
        'Une sauvegarde faite par l’ancienne version (fichier .jvpresence) peut être restaurée dans Ki&La. Comme toute restauration, elle remplace toutes les données de l’application. Ce fichier est en clair, comme la sauvegarde de Ki&La.',
      ),
    ]);
  });

  it('section minimale sur l’iPhone, texte exact, rien sur iCloud', () => {
    expect(section(privacy, IPHONE)?.blocks).toEqual([
      paragraph(
        'La version 1.1.x de « presence » reste en place sur iPhone jusqu’à la version iPhone de Ki&La. L’éditeur ne reçoit aucune de ses données. Ses sauvegardes se restaurent dans Ki&La sur Android.',
      ),
    ]);
    for (const doc of documents) expect(documentText(doc).toLowerCase()).not.toContain('icloud');
  });
});

describe('114 ABS-05 ABS-08 autres passages de la politique', () => {
  it('« En bref » : la section iPhone annoncée, le même texte pour l’application Android', () => {
    expect(section(privacy, 'En bref')?.blocks[1]).toEqual(
      paragraph(
        'Ce texte décrit l’application Android ; une section dit ce qui vaut pour l’ancienne version encore installée sur iPhone. Pour l’application Android, il est le même dans l’application et dans sa version en ligne.',
      ),
    );
  });

  it('« Tout effacer » cite tous les fichiers de l’ancienne version, cache compris (111f)', () => {
    const items = section(privacy, 'Effacer')?.blocks[0];
    expect(items?.kind === 'list' && items.items[2]).toBe(
      '« Tout effacer », dans les Paramètres, efface toutes les données de l’application sur cet appareil, après une double confirmation, y compris tous les fichiers de l’ancienne version (ancienne base, copie de secours, réglages, ancienne base mise de côté, copies laissées dans le cache). Les fichiers déjà exportés (sauvegarde, export CSV, rapport PDF) ne sont pas effacés : ils sont hors de l’application, sous votre garde.',
    );
  });

  it('M1 111p : aucune copie de ce qui est supprimé, hors l’ancienne base mise de côté', () => {
    expect(section(privacy, 'Effacer')?.blocks[1]).toEqual(
      paragraph(
        'Une suppression efface vraiment : les valeurs effacées sont aussi écrasées dans le fichier de la base. L’application ne garde aucune copie de ce qui est supprimé, hors l’ancienne base mise de côté ou restée à côté des données de Ki&La, effacée par « Tout effacer », ou avec la copie de secours après sa reprise. Une sauvegarde exportée, elle, garde ce qu’elle contenait.',
      ),
    );
  });

  it('111f copies temporaires du cache, y compris celles de l’ancienne version', () => {
    expect(section(privacy, 'Où, et comment c’est protégé')?.blocks[2]).toEqual(
      paragraph(
        'Pour préparer un export ou vérifier un fichier choisi, l’application écrit des copies temporaires, en clair, dans son cache privé : sauvegarde, export CSV, rapport PDF, fichier choisi pour une restauration ou un import, copie de l’ancienne base pour « Reprendre les anciennes données ». Elles sont effacées, y compris celles laissées par l’ancienne version, au démarrage de l’application et par « Tout effacer ».',
      ),
    );
  });

  it('ABS-08 « aucune donnée collectée » gardé', () => {
    expect(documentText(privacy)).toContain('Aucune donnée collectée');
  });
});

describe('114 conditions d’utilisation', () => {
  it('« En bref » : la 1.1.x sur iPhone suit ces conditions, hors passages propres à Android', () => {
    expect(section(terms, 'En bref')?.blocks[1]).toEqual(
      paragraph(
        'Ces conditions décrivent l’application Android. L’ancienne version 1.1.x encore installée sur iPhone suit ces mêmes conditions jusqu’à la version iPhone de Ki&La, sauf les passages propres à Android.',
      ),
    );
  });

  it('« Évolutions et arrêt » : la 2.0.0 reprend les données de la 1.1.x', () => {
    expect(documentText(terms)).toContain(
      'Une mise à jour garde les données déjà enregistrées sur l’appareil. La version 2.0.0 reprend sur l’appareil les données de l’ancienne version « presence » 1.1.x ; la politique de confidentialité en donne le détail.',
    );
  });
});

describe('114 ABS-06 aucun chiffrement promis, ni même nommé', () => {
  it.each(documents.map((d) => [d.id, d]))('%s : aucun mot en « chiffr »', (_, doc) => {
    expect(documentText(doc)).not.toMatch(/chiffr/i);
  });
});
