import { Kysely } from 'kysely';
import { Database } from './types.js';
import { generateUuidV7 } from './client.js';

export const INITIAL_CATEGORIES = [
  {
    name: 'Electrical',
    description: 'Power outages, lights, electrical hazards, faulty sockets',
    display_order: 1,
  },
  {
    name: 'Plumbing / Water',
    description: 'Leaks, clogged drains, low water pressure, broken fixtures',
    display_order: 2,
  },
  {
    name: 'Internet / Wi-Fi',
    description: 'Network downtime, slow speeds, access point failures',
    display_order: 3,
  },
  {
    name: 'Cleaning / Hygiene',
    description: 'Sanitation, trash accumulation, restroom hygiene',
    display_order: 4,
  },
  {
    name: 'Furniture',
    description: 'Broken chairs, desks, whiteboards, podiums',
    display_order: 5,
  },
  {
    name: 'Classroom / Lab',
    description: 'Projector failures, lab equipment, audio visual systems',
    display_order: 6,
  },
  {
    name: 'Hostel / Residence',
    description: 'Dormitory room repairs, bed frames, room locks',
    display_order: 7,
  },
  {
    name: 'Security',
    description: 'Broken locks, gate access, suspicious activity, lighting gaps',
    display_order: 8,
  },
  {
    name: 'Transportation',
    description: 'Campus shuttle issues, bike racks, transit delays',
    display_order: 9,
  },
  {
    name: 'Food / Cafeteria',
    description: 'Catering hygiene, cafeteria infrastructure, water coolers',
    display_order: 10,
  },
  {
    name: 'Parking',
    description: 'Unauthorized parking, barrier damage, EV charging points',
    display_order: 11,
  },
  {
    name: 'Grounds / Landscaping',
    description: 'Fallen branches, lawn maintenance, pathway hazards',
    display_order: 12,
  },
  {
    name: 'Equipment',
    description: 'General utility tools, gym equipment, maintenance machines',
    display_order: 13,
  },
  {
    name: 'Other',
    description: 'General campus issues not covered by standard categories',
    display_order: 14,
  },
];

export const INITIAL_PRIORITIES = [
  {
    code: 'LOW',
    name: 'Low Priority',
    rank_order: 1,
    description: 'Minor cosmetic issue or general maintenance inquiry',
  },
  {
    code: 'MEDIUM',
    name: 'Medium Priority',
    rank_order: 2,
    description: 'Noticeable issue causing inconvenience but not halting operations',
  },
  {
    code: 'HIGH',
    name: 'High Priority',
    rank_order: 3,
    description: 'Significant disruption impacting classrooms, dorms, or facilities',
  },
  {
    code: 'CRITICAL',
    name: 'Critical Priority',
    rank_order: 4,
    description: 'Immediate safety risk, facility failure, or severe hazard',
  },
];

export const INITIAL_CONFIGURATIONS = [
  {
    config_key: 'AUTO_CLOSE_DAYS',
    config_value: 7,
    description: 'Days after resolution before unconfirmed reports automatically close',
  },
  {
    config_key: 'MEDIA_RETENTION_MONTHS',
    config_value: 12,
    description: 'Months to retain media files after report closure',
  },
];

export async function seedInitialTaxonomyAndConfig(db: Kysely<Database>): Promise<void> {
  // 1. Seed Categories (idempotent insert)
  for (const cat of INITIAL_CATEGORIES) {
    const existing = await db
      .selectFrom('issue_categories')
      .where('name', '=', cat.name)
      .select('id')
      .executeTakeFirst();

    if (!existing) {
      await db
        .insertInto('issue_categories')
        .values({
          id: generateUuidV7(),
          name: cat.name,
          description: cat.description,
          display_order: cat.display_order,
          is_active: true,
        })
        .execute();
    }
  }

  // 2. Seed Priorities (idempotent insert)
  for (const pri of INITIAL_PRIORITIES) {
    const existing = await db
      .selectFrom('issue_priorities')
      .where('code', '=', pri.code)
      .select('id')
      .executeTakeFirst();

    if (!existing) {
      await db
        .insertInto('issue_priorities')
        .values({
          id: generateUuidV7(),
          code: pri.code,
          name: pri.name,
          rank_order: pri.rank_order,
          description: pri.description,
          is_active: true,
        })
        .execute();
    }
  }

  // 3. Seed Configurations (idempotent insert)
  for (const cfg of INITIAL_CONFIGURATIONS) {
    const existing = await db
      .selectFrom('institutional_configurations')
      .where('config_key', '=', cfg.config_key)
      .select('id')
      .executeTakeFirst();

    if (!existing) {
      await db
        .insertInto('institutional_configurations')
        .values({
          id: generateUuidV7(),
          config_key: cfg.config_key,
          config_value: JSON.stringify(cfg.config_value),
          description: cfg.description,
        })
        .execute();
    }
  }
}
