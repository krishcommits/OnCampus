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

  // 4. Seed Campus and Locations (idempotent insert)
  let campus = await db
    .selectFrom('campuses')
    .where('name', '=', 'Amrita Vishwa Vidyapeetham (Amritapuri Campus)')
    .select('id')
    .executeTakeFirst();

  if (!campus) {
    const campusId = generateUuidV7();
    await db
      .insertInto('campuses')
      .values({
        id: campusId,
        name: 'Amrita Vishwa Vidyapeetham (Amritapuri Campus)',
        code: 'AM-AMR',
        is_active: true,
      })
      .execute();
    campus = { id: campusId };
  }

  const initialBuildings = [
    { name: 'Academic Block A', code: 'AB-A' },
    { name: 'Academic Block B', code: 'AB-B' },
    { name: 'Main Building', code: 'MB' },
    { name: 'Central Library', code: 'LIB' },
    { name: 'Hostel Block 1', code: 'HB-1' },
    { name: 'Hostel Block 2', code: 'HB-2' },
    { name: 'Campus Cafeteria', code: 'CAF' },
  ];

  for (const bld of initialBuildings) {
    let building = await db
      .selectFrom('buildings')
      .where('campus_id', '=', campus.id)
      .where('name', '=', bld.name)
      .select('id')
      .executeTakeFirst();

    if (!building) {
      const buildingId = generateUuidV7();
      await db
        .insertInto('buildings')
        .values({
          id: buildingId,
          campus_id: campus.id,
          name: bld.name,
          code: bld.code,
          is_active: true,
        })
        .execute();
      building = { id: buildingId };
    }

    // Seed ground and 1st floor for each building
    for (const floorNum of [0, 1, 2]) {
      const floorName = floorNum === 0 ? 'Ground Floor' : `Floor ${floorNum}`;
      let floor = await db
        .selectFrom('floors')
        .where('building_id', '=', building.id)
        .where('floor_number', '=', floorNum)
        .select('id')
        .executeTakeFirst();

      if (!floor) {
        const floorId = generateUuidV7();
        await db
          .insertInto('floors')
          .values({
            id: floorId,
            building_id: building.id,
            floor_number: floorNum,
            name: floorName,
            is_active: true,
          })
          .execute();
        floor = { id: floorId };
      }

      // Seed a couple sample rooms
      const sampleRooms = [
        { name: `${bld.code} - Hall ${floorNum}01`, room_number: `${floorNum}01` },
        { name: `${bld.code} - Lab ${floorNum}02`, room_number: `${floorNum}02` },
        { name: `${bld.code} - Common Area`, room_number: null },
      ];

      for (const rm of sampleRooms) {
        const existingRoom = await db
          .selectFrom('rooms_areas')
          .where('floor_id', '=', floor.id)
          .where('name', '=', rm.name)
          .select('id')
          .executeTakeFirst();

        if (!existingRoom) {
          await db
            .insertInto('rooms_areas')
            .values({
              id: generateUuidV7(),
              floor_id: floor.id,
              name: rm.name,
              room_number: rm.room_number,
              area_type: 'FACILITY',
              is_active: true,
            })
            .execute();
        }
      }
    }
  }

  // 5. Seed Campus Notices / Announcements (idempotent)
  const existingNotice = await db.selectFrom('announcements').select('id').executeTakeFirst();
  if (!existingNotice) {
    // Find an admin or system user ID or reporter
    const adminUser = await db.selectFrom('users').select('id').executeTakeFirst();
    if (adminUser) {
      await db
        .insertInto('announcements')
        .values({
          id: generateUuidV7(),
          author_id: adminUser.id,
          title: 'Scheduled Campus Wi-Fi Network Optimization',
          content:
            'Campus ICT Services will conduct routine access point maintenance across Academic Blocks A & B this Sunday between 02:00 AM and 05:00 AM. Intermittent connectivity may occur during this maintenance window.',
          priority: 'NORMAL',
          target_audience: 'ALL',
          is_pinned: true,
          is_active: true,
          published_at: new Date(),
        })
        .execute();

      await db
        .insertInto('announcements')
        .values({
          id: generateUuidV7(),
          author_id: adminUser.id,
          title: 'Monsoon Campus Cleanliness Drive',
          content:
            'Join the student council and facilities team this Friday afternoon for our campus-wide cleanliness and sustainability drive. Eco-bins are installed across hostel courtyards.',
          priority: 'NORMAL',
          target_audience: 'STUDENTS_ONLY',
          is_pinned: false,
          is_active: true,
          published_at: new Date(),
        })
        .execute();
    }
  }
}
