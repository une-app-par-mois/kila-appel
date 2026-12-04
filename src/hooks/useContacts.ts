// Contacts d'urgence pour les écrans (EX-05, EX-06, CONV-10). Même contrat que useMembers.
import { useCallback, useMemo } from 'react';
import { contactsRepo, type EmergencyContact } from '@/data/contactsRepo';
import { DataError } from '@/data/errors';
import { type ContactInput, validateContact } from '@/domain/validation';
import { notifyDataChanged } from '@/hooks/dataChanged';
import { thenEraseSafetyCopy } from '@/hooks/safetyCopyTrigger';
import { useDatabase } from '@/hooks/useDatabase';
import { useLoaded } from '@/hooks/useLoaded';

const useRepo = () => {
  const db = useDatabase();
  return useMemo(() => (db ? contactsRepo(db) : null), [db]);
};
type Repo = NonNullable<ReturnType<typeof useRepo>>;

const useChange = (repo: Repo | null) =>
  useCallback(
    async <T>(action: (r: Repo) => Promise<T>): Promise<T> => {
      if (!repo) throw new DataError('DB_NOT_READY');
      const result = await action(repo);
      notifyDataChanged();
      return result;
    },
    [repo],
  );

/** Contacts d'un membre dans l'ordre, et leurs actions (fiche). */
export const useMemberContacts = (memberId: number) => {
  const repo = useRepo();
  const load = useMemo(() => (repo ? () => repo.listByMember(memberId) : null), [repo, memberId]);
  const { value, loadFailed } = useLoaded(load, 'CONTACTS_LOAD_FAILED', { memberId });
  const change = useChange(repo);
  const reorder = useCallback(
    (ids: number[]) => change((r) => r.reorder(memberId, ids)),
    [change, memberId],
  );
  return { contacts: value ?? null, loadFailed, reorder };
};

/**
 * Ticket 111g : la saisie, normalisée comme à l'enregistrement, redonne-t-elle le contact chargé ?
 * Une saisie refusée n'est jamais « inchangée » : l'écriture la refuse avec son message.
 */
const unchanged = (saved: EmergencyContact | null, input: ContactInput): boolean => {
  if (saved === null) return false;
  try {
    const next = validateContact(input);
    return next.label === saved.label && next.phone === saved.phone;
  } catch {
    return false;
  }
};

/** Un contact (`null` : nouveau) et ses actions (formulaire). */
export const useContact = (id: number | null) => {
  const db = useDatabase();
  const repo = useRepo();
  const load = useMemo(() => (repo && id !== null ? () => repo.get(id) : null), [repo, id]);
  const { value, loaded, loadFailed } = useLoaded(load, 'CONTACT_LOAD_FAILED', {
    contactId: id ?? 0,
  });
  const change = useChange(repo);
  const create = useCallback(
    (memberId: number, input: ContactInput) => change((r) => r.create(memberId, input)),
    [change],
  );
  // Ticket 111g (ABS-05) : corriger ou supprimer un contact efface la copie de secours de
  // l'ancienne version, après l'écriture réussie ; créer ou réordonner, non. Enregistré sans
  // changement : rien n'est écrit ni effacé, comme pour la fiche d'un membre (contradicteur).
  const saved = value ?? null;
  const update = useCallback(
    async (input: ContactInput): Promise<void> => {
      if (unchanged(saved, input)) return;
      await change((r) => r.update(id ?? 0, input)).then(thenEraseSafetyCopy(db));
    },
    [db, change, id, saved],
  );
  const remove = useCallback(
    () => change((r) => r.remove(id ?? 0)).then(thenEraseSafetyCopy(db)),
    [db, change, id],
  );
  return { contact: value ?? null, loaded, loadFailed, create, update, remove };
};

/** EX-06 : membres courants trouvés et leurs contacts ; `[]` pour une saisie vide. */
export const useContactSearch = (query: string, today: string) => {
  const repo = useRepo();
  const load = useMemo(() => (repo ? () => repo.search(query, today) : null), [repo, query, today]);
  const { value, loadFailed } = useLoaded(load, 'CONTACT_SEARCH_FAILED', {}, true);
  return { results: value ?? null, loadFailed };
};
