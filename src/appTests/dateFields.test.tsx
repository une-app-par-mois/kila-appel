// Champs de date des formulaires (ticket 088) : pavé numérique et « / » ajoutés à la frappe, sur
// chaque écran (nouveau membre, fiche du membre, saison, inscription). Vraie base node:sqlite et
// jeu fictif (SEC-13).
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { type Seeded, seed } from '@/__fixtures__/seed';
import Enroll from '@/app/groupes/[id]/inscrire';
import Member from '@/app/membres/[id]';
import NewMember from '@/app/membres/nouveau';
import SeasonForm from '@/app/saisons/[id]';
import { labels } from '@/config/libelles';
import type { Db } from '@/data/db';
import { openNodeDb } from '@/data/nodeDb';
import { prepareDatabase } from '@/data/open';

let mockDb: Db | null = null;
jest.mock('@/hooks/useDatabase', () => ({ useDatabase: () => mockDb }));
jest.mock('@/data/log', () => ({ log: jest.fn() }));

const routes = {
  'groupes/[id]/inscrire': Enroll,
  'membres/nouveau': NewMember,
  'membres/[id]': Member,
  'saisons/[id]': SeasonForm,
};

/** Vide le champ, puis tape les chiffres un à un, chaque saisie partant du texte affiché. */
const typeDigits = async (label: string, digits: string) => {
  await fireEvent.changeText(await screen.findByLabelText(label), '');
  for (const digit of digits) {
    const field = screen.getByLabelText(label);
    await fireEvent.changeText(field, `${field.props.value}${digit}`);
  }
};

describe('Champs de date des formulaires (088)', () => {
  let db: Db;
  let s: Seeded;
  beforeEach(async () => {
    db = await prepareDatabase(openNodeDb());
    s = await seed(db);
    mockDb = db;
  });
  afterEach(async () => {
    mockDb = null;
    await db.close();
  });

  const cases: [string, () => string, string][] = [
    ['nouveau membre, naissance', () => '/membres/nouveau', labels.memberForm.birthDate],
    ['fiche du membre, naissance', () => `/membres/${s.memberId}`, labels.memberForm.birthDate],
    ['saison, début', () => `/saisons/${s.seasonId}`, labels.seasonForm.start],
    ['saison, fin', () => `/saisons/${s.seasonId}`, labels.seasonForm.end],
    [
      'inscription, à partir du',
      () => `/groupes/${s.groupId}/inscrire`,
      labels.enrollment.startDate,
    ],
  ];

  it.each(cases)(
    '088 %s : pavé numérique, « 27122026 » affiche « 27/12/2026 »',
    async (_, url, label) => {
      await renderRouter(routes, { initialUrl: url() });
      await typeDigits(label, '271');
      expect(screen.getByLabelText(label).props.value).toBe('27/1');
      await typeDigits(label, '27122026');
      const field = screen.getByLabelText(label);
      expect(field.props.value).toBe('27/12/2026');
      expect(field.props.keyboardType).toBe('number-pad');
    },
  );
});
