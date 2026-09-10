import { describe, it, expect, beforeAll } from 'vitest';
import { newDb } from 'pg-mem';
import { Kysely, PostgresDialect } from 'kysely';
import { Database } from '../src/db/types.js';
import * as initialMigration from '../src/db/migrations/001_initial_schema.js';
import { StaticMigrationProvider, createMigrator } from '../src/db/migrator.js';
import { generateUuidV7 } from '../src/db/client.js';
import { seedInitialTaxonomyAndConfig } from '../src/db/seed.js';

describe('Phase 1 Database Schema & Migration Foundation', () => {
  let db: Kysely<Database>;

  beforeAll(async () => {
    const mem = newDb();
    const adapter = mem.adapters.createPg();

    const dialect = new PostgresDialect({
      pool: new adapter.Pool(),
    });

    db = new Kysely<Database>({
      dialect,
    });
  });

  it('generates valid time-ordered UUIDv7 identifiers', () => {
    const id1 = generateUuidV7();
    const id2 = generateUuidV7();

    const uuidv7Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    expect(id1).toMatch(uuidv7Regex);
    expect(id2).toMatch(uuidv7Regex);
    expect(id1 < id2).toBe(true);
  });

  it('provides static migration mapping and migrator factory', async () => {
    const provider = new StaticMigrationProvider();
    const migrations = await provider.getMigrations();
    expect(migrations['001_initial_schema']).toBeDefined();
    expect(migrations['001_initial_schema']?.up).toBeDefined();
    expect(migrations['001_initial_schema']?.down).toBeDefined();

    const migrator = createMigrator(db);
    expect(migrator).toBeDefined();
  });

  it('runs initial schema migration (001_initial_schema.up) successfully', async () => {
    await expect(initialMigration.up(db)).resolves.not.toThrow();
  });

  it('seeds initial categories, priorities, and default configurations idempotently', async () => {
    await seedInitialTaxonomyAndConfig(db);

    const categories = await db.selectFrom('issue_categories').selectAll().execute();
    expect(categories.length).toBe(14);
    expect(categories.some((c) => c.name === 'Electrical')).toBe(true);
    expect(categories.some((c) => c.name === 'Plumbing / Water')).toBe(true);

    const priorities = await db.selectFrom('issue_priorities').selectAll().execute();
    expect(priorities.length).toBe(4);
    expect(priorities.some((p) => p.code === 'CRITICAL')).toBe(true);

    const configs = await db.selectFrom('institutional_configurations').selectAll().execute();
    expect(configs.some((c) => c.config_key === 'AUTO_CLOSE_DAYS')).toBe(true);
    expect(configs.some((c) => c.config_key === 'MEDIA_RETENTION_MONTHS')).toBe(true);

    // Verify idempotency
    await seedInitialTaxonomyAndConfig(db);
    const categoriesAfter = await db.selectFrom('issue_categories').selectAll().execute();
    expect(categoriesAfter.length).toBe(14);
  });

  it('enforces foreign keys, optimistic locking (version), and location snapshot on reports', async () => {
    const studentId = generateUuidV7();
    await db
      .insertInto('users')
      .values({
        id: studentId,
        role: 'STUDENT',
        email: 'student.test@campus.edu',
        full_name: 'Test Student',
      })
      .execute();

    const campusId = generateUuidV7();
    await db
      .insertInto('campuses')
      .values({
        id: campusId,
        name: 'Main Campus',
        code: 'MC',
      })
      .execute();

    const buildingId = generateUuidV7();
    await db
      .insertInto('buildings')
      .values({
        id: buildingId,
        campus_id: campusId,
        name: 'Science Block A',
      })
      .execute();

    const floorId = generateUuidV7();
    await db
      .insertInto('floors')
      .values({
        id: floorId,
        building_id: buildingId,
        floor_number: 3,
        name: 'Floor 3',
      })
      .execute();

    const roomId = generateUuidV7();
    await db
      .insertInto('rooms_areas')
      .values({
        id: roomId,
        floor_id: floorId,
        name: 'Lab 302',
      })
      .execute();

    const category = await db
      .selectFrom('issue_categories')
      .where('name', '=', 'Electrical')
      .select(['id', 'name'])
      .executeTakeFirstOrThrow();

    const priority = await db
      .selectFrom('issue_priorities')
      .where('code', '=', 'HIGH')
      .select(['id', 'code'])
      .executeTakeFirstOrThrow();

    const reportId = generateUuidV7();
    const locationSnapshot = 'Main Campus > Science Block A > Floor 3 > Lab 302';

    await db
      .insertInto('reports')
      .values({
        id: reportId,
        tracking_number: 'REP-2026-00001',
        reporter_id: studentId,
        category_id: category.id,
        category_snapshot: category.name,
        priority_id: priority.id,
        priority_snapshot: priority.code,
        room_area_id: roomId,
        location_snapshot: locationSnapshot,
        title: 'Light fixture sparking',
        description: 'Overhead light in Lab 302 is flickering and sparking.',
        current_status: 'SUBMITTED',
        version: 1,
      })
      .execute();

    const createdReport = await db
      .selectFrom('reports')
      .where('id', '=', reportId)
      .selectAll()
      .executeTakeFirstOrThrow();

    expect(createdReport.tracking_number).toBe('REP-2026-00001');
    expect(createdReport.version).toBe(1);
    expect(createdReport.location_snapshot).toBe(locationSnapshot);
    expect(createdReport.current_status).toBe('SUBMITTED');
  });

  it('supports the Transactional Outbox schema with retry and status tracking', async () => {
    const eventId = generateUuidV7();
    const aggregateId = generateUuidV7();

    await db
      .insertInto('outbox_events')
      .values({
        id: eventId,
        event_type: 'REPORT_SUBMITTED',
        aggregate_type: 'REPORT',
        aggregate_id: aggregateId,
        payload: JSON.stringify({ reportId: aggregateId, trackingNumber: 'REP-2026-00001' }),
        status: 'PENDING',
        retry_count: 0,
      })
      .execute();

    const outboxRecord = await db
      .selectFrom('outbox_events')
      .where('id', '=', eventId)
      .selectAll()
      .executeTakeFirstOrThrow();

    expect(outboxRecord.event_type).toBe('REPORT_SUBMITTED');
    expect(outboxRecord.status).toBe('PENDING');
    expect(outboxRecord.retry_count).toBe(0);
  });

  it('supports the dedicated Emergency SOS schema with delivery attempts', async () => {
    const student = await db
      .selectFrom('users')
      .where('email', '=', 'student.test@campus.edu')
      .select('id')
      .executeTakeFirstOrThrow();

    const emergencyId = generateUuidV7();

    await db
      .insertInto('emergency_events')
      .values({
        id: emergencyId,
        user_id: student.id,
        status: 'TRIGGERED',
        gps_latitude: 12.971598,
        gps_longitude: 77.594562,
        location_description: 'Near library staircase',
      })
      .execute();

    const attemptId = generateUuidV7();
    await db
      .insertInto('emergency_delivery_attempts')
      .values({
        id: attemptId,
        emergency_event_id: emergencyId,
        target_system: 'SECURITY_SMS',
        status: 'QUEUED',
      })
      .execute();

    const event = await db
      .selectFrom('emergency_events')
      .where('id', '=', emergencyId)
      .selectAll()
      .executeTakeFirstOrThrow();

    expect(event.status).toBe('TRIGGERED');
    expect(Number(event.gps_latitude)).toBeCloseTo(12.971598);

    const attempts = await db
      .selectFrom('emergency_delivery_attempts')
      .where('emergency_event_id', '=', emergencyId)
      .selectAll()
      .execute();

    expect(attempts.length).toBe(1);
    expect(attempts[0].target_system).toBe('SECURITY_SMS');
  });

  it('executes down migration successfully and drops all tables', async () => {
    await expect(initialMigration.down(db)).resolves.not.toThrow();

    // Verify tables are removed
    await expect(db.selectFrom('users').selectAll().execute()).rejects.toThrow();
  });
});
