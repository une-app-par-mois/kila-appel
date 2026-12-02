// Nom d'une séance (ticket 066a, Q17, EX-09) : règle seule, sans base. Nom du créneau d'abord,
// sinon les groupes joints (F-11) ; séance fermée : ses groupes actifs ; aucun groupe : `null`
// (« Groupe supprimé », EX-02). Fonctions pures du domaine depuis le ticket 072c.
import { closedName, joined, sessionName, slotSessionName } from '@/domain/sessionNames';

const poussins = { id: 1, name: 'Poussins', active: true };
const aines = { id: 2, name: 'Aînés', active: true };
const archived = (g: typeof poussins) => ({ ...g, active: false });

describe('Nom d’une séance (ticket 066a)', () => {
  it('EX-09 Q17 créneau nommé : son nom, enregistrée ou fermée, quels que soient ses groupes', () => {
    for (const closed of [false, true]) {
      expect(sessionName({ slotName: 'Stage de Noël', groups: [aines, poussins], closed })).toBe(
        'Stage de Noël',
      );
      // Groupes tous archivés, ou tous supprimés : le nom du créneau reste.
      const groups = [archived(aines), archived(poussins)];
      expect(sessionName({ slotName: 'Stage de Noël', groups, closed })).toBe('Stage de Noël');
      expect(sessionName({ slotName: 'Stage de Noël', groups: [], closed })).toBe('Stage de Noël');
    }
  });

  it('F-11 créneau sans nom, nom vide ou blanc, créneau supprimé : groupes joints', () => {
    for (const slotName of [null, '', '   ']) {
      expect(sessionName({ slotName, groups: [aines, poussins], closed: false })).toBe(
        'Aînés et Poussins',
      );
    }
  });

  it('F-11 enregistrée : tous ses groupes, archivés compris ; fermée : ses groupes actifs (056)', () => {
    const groups = [archived(aines), poussins];
    expect(sessionName({ slotName: null, groups, closed: false })).toBe('Aînés et Poussins');
    expect(sessionName({ slotName: null, groups, closed: true })).toBe('Poussins');
    // Aucun groupe actif : tous ses groupes.
    const none = [archived(aines), archived(poussins)];
    expect(sessionName({ slotName: null, groups: none, closed: true })).toBe('Aînés et Poussins');
  });

  it('EX-02 F-13 aucun groupe restant et pas de nom de créneau : null (« Groupe supprimé »)', () => {
    expect(sessionName({ slotName: null, groups: [], closed: false })).toBeNull();
    expect(sessionName({ slotName: '', groups: [], closed: true })).toBeNull();
    expect(joined([])).toBeNull();
    expect(closedName([])).toBeNull();
  });

  it('EX-09 Q17 slotSessionName : nom du créneau, sinon tous les groupes passés, triés par nom (072c)', () => {
    expect(slotSessionName('Stage de Noël', [poussins, aines])).toBe('Stage de Noël');
    // Groupes triés comme les sections de l'appel (sortGroups).
    expect(slotSessionName(null, [poussins, aines])).toBe('Aînés et Poussins');
    expect(slotSessionName('  ', [poussins, aines])).toBe('Aînés et Poussins');
    // Un groupe passé archivé est marqué actif : l'appelant ne passe que les groupes actifs.
    expect(slotSessionName(null, [poussins, archived(aines)])).toBe('Aînés et Poussins');
    expect(slotSessionName(null, [])).toBe('');
  });
});
