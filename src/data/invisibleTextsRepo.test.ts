/**
 * @jest-environment node
 */
// SEC-06 (ticket 044c) : les dépôts des saisons, des créneaux et des contacts refusent un caractère
// invisible à la création et à la modification, sans rien écrire. Points de code écrits en clair.
import { char, hexCodes } from '@/__fixtures__/codePoints';
import { count, type Seeded, seed } from '@/__fixtures__/seed';
import { contactsRepo } from '@/data/contactsRepo';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';
import { seasonsRepo } from '@/data/seasonsRepo';
import { slotsRepo } from '@/data/slotsRepo';

const TODAY = '2026-11-27';
const REFUSED = hexCodes([0x202e, 0x200b, 0x2060, 0xfffb, 0xe0001]);
const invalidChar = expect.objectContaining({ code: 'NAME_INVALID_CHAR' });
const FAMILY = char(0x1f469, 0x200d, 0x1f467);
const HEART = char(0x2764, 0xfe0f);

describe('SEC-06 dépôts : saison, créneau, contact (ticket 044c)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
  });
  afterEach(async () => {
    await db.close();
  });

  const season = (name: string) => ({ name, startDate: '2028-09-01', endDate: '2029-07-31' });
  const slot = (place: string | null, name: string | null) => ({
    weekday: 2,
    startTime: '18:00',
    durationMin: 60,
    place,
    name,
    groupIds: [s.groupId],
  });

  it.each(REFUSED)(
    'SEC-06 saison : U+%s refusé à la création et à la modification',
    async (_l, c) => {
      const repo = seasonsRepo(db);
      const before = await count(db, 'seasons');
      await expect(repo.create(season(`2028${char(c)}-2029`))).rejects.toThrow(invalidChar);
      expect(await count(db, 'seasons')).toBe(before);
      const id = await repo.create(season('2028-2029'));
      // Refus attendu, que `update` le lève tout de suite ou par sa promesse.
      await expect(async () => repo.update(id, season(`2028${char(c)}-2029`))).rejects.toThrow(
        invalidChar,
      );
      expect(await count(db, 'seasons', 'id = ? AND name = ?', [id, '2028-2029'])).toBe(1);
    },
  );

  it.each(REFUSED)('SEC-06 créneau : U+%s refusé dans le lieu et le nom', async (_l, c) => {
    const repo = slotsRepo(db);
    const before = await count(db, 'slots');
    const bad = `Gym${char(c)}nase`;
    await expect(repo.create(s.seasonId, slot(bad, null), TODAY)).rejects.toThrow(invalidChar);
    await expect(repo.create(s.seasonId, slot(null, bad), TODAY)).rejects.toThrow(invalidChar);
    expect(await count(db, 'slots')).toBe(before);
    await expect(repo.update(s.slotId, slot(bad, null), TODAY)).rejects.toThrow(invalidChar);
    await expect(repo.update(s.slotId, slot(null, bad), TODAY)).rejects.toThrow(invalidChar);
    expect(await count(db, 'slots', 'place = ? OR name = ?', [bad, bad])).toBe(0);
  });

  it.each(REFUSED)(
    'SEC-06 contact : U+%s refusé à la création et à la modification',
    async (_l, c) => {
      const repo = contactsRepo(db);
      const before = await count(db, 'emergency_contacts');
      const bad = { label: `Sa${char(c)} mère`, phone: '0612345678' };
      await expect(repo.create(s.memberId, bad)).rejects.toThrow(invalidChar);
      expect(await count(db, 'emergency_contacts')).toBe(before);
      const [first] = await repo.listByMember(s.memberId);
      await expect(repo.update(first?.id ?? 0, bad)).rejects.toThrow(invalidChar);
      expect((await repo.get(first?.id ?? 0))?.label).toBe('Parent');
    },
  );

  it('SEC-06 émojis composés (U+200D, U+FE0F) acceptés dans les trois dépôts', async () => {
    const text = `Club ${FAMILY}${HEART}`;
    const seasonId = await seasonsRepo(db).create(season(text));
    expect(await count(db, 'seasons', 'id = ? AND name = ?', [seasonId, text])).toBe(1);
    const slotId = await slotsRepo(db).create(s.seasonId, slot(text, text), TODAY);
    expect(await slotsRepo(db).get(slotId)).toEqual(
      expect.objectContaining({ place: text, name: text }),
    );
    const contactId = await contactsRepo(db).create(s.memberId, {
      label: text,
      phone: '0612345678',
    });
    expect((await contactsRepo(db).get(contactId))?.label).toBe(text);
  });
});
