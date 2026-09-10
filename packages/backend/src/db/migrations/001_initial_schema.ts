import { Kysely, sql } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  // 1. users
  await db.schema
    .createTable('users')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('role', 'varchar(20)', (col) =>
      col.notNull().check(sql`role IN ('STUDENT', 'STAFF', 'ADMIN')`),
    )
    .addColumn('email', 'varchar(255)', (col) => col.notNull().unique())
    .addColumn('full_name', 'varchar(255)', (col) => col.notNull())
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .execute();

  await db.schema
    .createIndex('idx_users_role_active')
    .on('users')
    .columns(['role', 'is_active'])
    .execute();

  // 2. auth_identities
  await db.schema
    .createTable('auth_identities')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('user_id', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('provider_name', 'varchar(50)', (col) => col.notNull())
    .addColumn('provider_subject_id', 'varchar(255)', (col) => col.notNull())
    .addColumn('password_hash', 'text')
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addUniqueConstraint('uq_auth_identities_provider_sub', [
      'provider_name',
      'provider_subject_id',
    ])
    .execute();

  await db.schema
    .createIndex('idx_auth_identities_user')
    .on('auth_identities')
    .column('user_id')
    .execute();

  // 3. student_profiles
  await db.schema
    .createTable('student_profiles')
    .addColumn('user_id', 'uuid', (col) =>
      col.primaryKey().references('users.id').onDelete('cascade'),
    )
    .addColumn('student_id_number', 'varchar(100)', (col) => col.notNull().unique())
    .addColumn('academic_department', 'varchar(255)')
    .addColumn('enrollment_year', 'integer')
    .addColumn('phone_number', 'varchar(50)')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // 4. staff_profiles
  await db.schema
    .createTable('staff_profiles')
    .addColumn('user_id', 'uuid', (col) =>
      col.primaryKey().references('users.id').onDelete('cascade'),
    )
    .addColumn('employee_id_number', 'varchar(100)', (col) => col.notNull().unique())
    .addColumn('office_location', 'varchar(255)')
    .addColumn('title', 'varchar(255)')
    .addColumn('operational_status', 'varchar(50)', (col) => col.notNull().defaultTo('ACTIVE'))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // 5. departments
  await db.schema
    .createTable('departments')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('name', 'varchar(255)', (col) => col.notNull())
    .addColumn('code', 'varchar(50)', (col) => col.notNull().unique())
    .addColumn('routing_email', 'varchar(255)')
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .execute();

  // 6. department_memberships
  await db.schema
    .createTable('department_memberships')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('user_id', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('department_id', 'uuid', (col) =>
      col.notNull().references('departments.id').onDelete('restrict'),
    )
    .addColumn('is_primary', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addUniqueConstraint('uq_dept_memberships_user_dept', ['user_id', 'department_id'])
    .execute();

  await db.schema
    .createIndex('idx_dept_memberships_user')
    .on('department_memberships')
    .column('user_id')
    .execute();

  await db.schema
    .createIndex('idx_dept_memberships_dept')
    .on('department_memberships')
    .column('department_id')
    .execute();

  // 7. staff_department_scopes
  await db.schema
    .createTable('staff_department_scopes')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('user_id', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('department_id', 'uuid', (col) =>
      col.notNull().references('departments.id').onDelete('cascade'),
    )
    .addColumn('can_assign_reports', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('can_view_department_analytics', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('can_manage_department_staff', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addUniqueConstraint('uq_staff_dept_scopes_user_dept', ['user_id', 'department_id'])
    .execute();

  // 8. campuses
  await db.schema
    .createTable('campuses')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('name', 'varchar(255)', (col) => col.notNull().unique())
    .addColumn('code', 'varchar(50)')
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .execute();

  // 9. buildings
  await db.schema
    .createTable('buildings')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('campus_id', 'uuid', (col) =>
      col.notNull().references('campuses.id').onDelete('restrict'),
    )
    .addColumn('name', 'varchar(255)', (col) => col.notNull())
    .addColumn('code', 'varchar(50)')
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .addUniqueConstraint('uq_buildings_campus_name', ['campus_id', 'name'])
    .execute();

  await db.schema.createIndex('idx_buildings_campus').on('buildings').column('campus_id').execute();

  // 10. floors
  await db.schema
    .createTable('floors')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('building_id', 'uuid', (col) =>
      col.notNull().references('buildings.id').onDelete('restrict'),
    )
    .addColumn('floor_number', 'integer', (col) => col.notNull())
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .addUniqueConstraint('uq_floors_building_number', ['building_id', 'floor_number'])
    .execute();

  await db.schema.createIndex('idx_floors_building').on('floors').column('building_id').execute();

  // 11. rooms_areas
  await db.schema
    .createTable('rooms_areas')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('floor_id', 'uuid', (col) =>
      col.notNull().references('floors.id').onDelete('restrict'),
    )
    .addColumn('name', 'varchar(255)', (col) => col.notNull())
    .addColumn('room_number', 'varchar(50)')
    .addColumn('area_type', 'varchar(50)')
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .addUniqueConstraint('uq_rooms_areas_floor_name', ['floor_id', 'name'])
    .execute();

  await db.schema
    .createIndex('idx_rooms_areas_floor')
    .on('rooms_areas')
    .column('floor_id')
    .execute();

  // 12. issue_categories
  await db.schema
    .createTable('issue_categories')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('name', 'varchar(255)', (col) => col.notNull().unique())
    .addColumn('description', 'text')
    .addColumn('icon', 'varchar(100)')
    .addColumn('default_department_id', 'uuid', (col) =>
      col.references('departments.id').onDelete('set null'),
    )
    .addColumn('display_order', 'integer', (col) => col.notNull().defaultTo(0))
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .execute();

  // 13. issue_priorities
  await db.schema
    .createTable('issue_priorities')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('code', 'varchar(50)', (col) => col.notNull().unique())
    .addColumn('name', 'varchar(100)', (col) => col.notNull())
    .addColumn('rank_order', 'integer', (col) => col.notNull().unique())
    .addColumn('description', 'text')
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // 14. reports
  await db.schema
    .createTable('reports')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('tracking_number', 'varchar(50)', (col) => col.notNull().unique())
    .addColumn('reporter_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('restrict'),
    )
    .addColumn('category_id', 'uuid', (col) =>
      col.notNull().references('issue_categories.id').onDelete('restrict'),
    )
    .addColumn('category_snapshot', 'varchar(255)', (col) => col.notNull())
    .addColumn('priority_id', 'uuid', (col) =>
      col.notNull().references('issue_priorities.id').onDelete('restrict'),
    )
    .addColumn('priority_snapshot', 'varchar(50)', (col) => col.notNull())
    .addColumn('room_area_id', 'uuid', (col) =>
      col.notNull().references('rooms_areas.id').onDelete('restrict'),
    )
    .addColumn('location_snapshot', 'text', (col) => col.notNull())
    .addColumn('gps_latitude', 'numeric(10, 7)', (col) =>
      col.check(sql`gps_latitude IS NULL OR (gps_latitude >= -90 AND gps_latitude <= 90)`),
    )
    .addColumn('gps_longitude', 'numeric(10, 7)', (col) =>
      col.check(sql`gps_longitude IS NULL OR (gps_longitude >= -180 AND gps_longitude <= 180)`),
    )
    .addColumn('department_id', 'uuid', (col) =>
      col.references('departments.id').onDelete('restrict'),
    )
    .addColumn('assigned_staff_id', 'uuid', (col) =>
      col.references('users.id').onDelete('set null'),
    )
    .addColumn('title', 'varchar(255)', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull())
    .addColumn('current_status', 'varchar(50)', (col) => col.notNull().defaultTo('SUBMITTED'))
    .addColumn('version', 'integer', (col) =>
      col
        .notNull()
        .defaultTo(1)
        .check(sql`version >= 1`),
    )
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('acknowledged_at', 'timestamptz')
    .addColumn('assigned_at', 'timestamptz')
    .addColumn('in_progress_at', 'timestamptz')
    .addColumn('resolved_at', 'timestamptz')
    .addColumn('closed_at', 'timestamptz')
    .addColumn('auto_closed_at', 'timestamptz')
    .addColumn('reopened_at', 'timestamptz')
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_reports_reporter_status')
    .on('reports')
    .columns(['reporter_id', 'current_status', 'created_at'])
    .execute();

  await db.schema
    .createIndex('idx_reports_assigned_staff')
    .on('reports')
    .columns(['assigned_staff_id', 'current_status'])
    .execute();

  await db.schema
    .createIndex('idx_reports_department_status')
    .on('reports')
    .columns(['department_id', 'current_status'])
    .execute();

  await db.schema
    .createIndex('idx_reports_category_priority')
    .on('reports')
    .columns(['category_id', 'priority_id', 'current_status'])
    .execute();

  // 15. report_status_history
  await db.schema
    .createTable('report_status_history')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('report_id', 'uuid', (col) =>
      col.notNull().references('reports.id').onDelete('cascade'),
    )
    .addColumn('from_status', 'varchar(50)')
    .addColumn('to_status', 'varchar(50)', (col) => col.notNull())
    .addColumn('actor_id', 'uuid', (col) => col.references('users.id').onDelete('set null'))
    .addColumn('actor_role', 'varchar(50)')
    .addColumn('transition_reason', 'text')
    .addColumn('is_automatic', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_status_history_report')
    .on('report_status_history')
    .columns(['report_id', 'created_at'])
    .execute();

  // 16. report_assignment_history
  await db.schema
    .createTable('report_assignment_history')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('report_id', 'uuid', (col) =>
      col.notNull().references('reports.id').onDelete('cascade'),
    )
    .addColumn('previous_department_id', 'uuid', (col) =>
      col.references('departments.id').onDelete('set null'),
    )
    .addColumn('new_department_id', 'uuid', (col) =>
      col.references('departments.id').onDelete('set null'),
    )
    .addColumn('previous_staff_id', 'uuid', (col) =>
      col.references('users.id').onDelete('set null'),
    )
    .addColumn('new_staff_id', 'uuid', (col) => col.references('users.id').onDelete('set null'))
    .addColumn('assigned_by_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('restrict'),
    )
    .addColumn('reassignment_reason', 'text')
    .addColumn('assigned_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_assignment_history_report')
    .on('report_assignment_history')
    .columns(['report_id', 'assigned_at'])
    .execute();

  // 17. report_progress_notes
  await db.schema
    .createTable('report_progress_notes')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('report_id', 'uuid', (col) =>
      col.notNull().references('reports.id').onDelete('cascade'),
    )
    .addColumn('author_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('restrict'),
    )
    .addColumn('author_role', 'varchar(50)', (col) => col.notNull())
    .addColumn('note_text', 'text', (col) => col.notNull())
    .addColumn('visibility_scope', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('PUBLIC')
        .check(sql`visibility_scope IN ('PUBLIC', 'INTERNAL')`),
    )
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_progress_notes_report')
    .on('report_progress_notes')
    .columns(['report_id', 'visibility_scope', 'created_at'])
    .execute();

  // 18. report_media
  await db.schema
    .createTable('report_media')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('report_id', 'uuid', (col) => col.references('reports.id').onDelete('cascade'))
    .addColumn('uploader_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('restrict'),
    )
    .addColumn('storage_bucket', 'varchar(255)', (col) => col.notNull())
    .addColumn('storage_key', 'varchar(500)', (col) => col.notNull().unique())
    .addColumn('original_file_name', 'varchar(255)', (col) => col.notNull())
    .addColumn('mime_type', 'varchar(100)', (col) => col.notNull())
    .addColumn('file_size_bytes', 'bigint', (col) =>
      col.notNull().check(sql`file_size_bytes > 0 AND file_size_bytes <= 52428800`),
    )
    .addColumn('sha256_checksum', 'varchar(64)')
    .addColumn('upload_status', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('PENDING')
        .check(sql`upload_status IN ('PENDING', 'VERIFIED', 'REJECTED')`),
    )
    .addColumn('quarantine_status', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('CLEAN')
        .check(sql`quarantine_status IN ('CLEAN', 'SUSPICIOUS', 'QUARANTINED')`),
    )
    .addColumn('retention_status', 'varchar(30)', (col) =>
      col
        .notNull()
        .defaultTo('ACTIVE')
        .check(sql`retention_status IN ('ACTIVE', 'SCHEDULED_DELETION', 'DELETED')`),
    )
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('deleted_at', 'timestamptz')
    .execute();

  await db.schema
    .createIndex('idx_report_media_report')
    .on('report_media')
    .column('report_id')
    .execute();

  await db.schema
    .createIndex('idx_report_media_retention')
    .on('report_media')
    .columns(['retention_status', 'created_at'])
    .execute();

  // 19. notifications
  await db.schema
    .createTable('notifications')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('recipient_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('cascade'),
    )
    .addColumn('event_type', 'varchar(100)', (col) => col.notNull())
    .addColumn('title', 'varchar(255)', (col) => col.notNull())
    .addColumn('body', 'text', (col) => col.notNull())
    .addColumn('action_url', 'varchar(500)')
    .addColumn('is_read', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('read_at', 'timestamptz')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_notifications_recipient_unread')
    .on('notifications')
    .columns(['recipient_id', 'is_read', 'created_at'])
    .execute();

  // 20. notification_delivery_attempts
  await db.schema
    .createTable('notification_delivery_attempts')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('notification_id', 'uuid', (col) =>
      col.notNull().references('notifications.id').onDelete('cascade'),
    )
    .addColumn('channel', 'varchar(20)', (col) =>
      col.notNull().check(sql`channel IN ('IN_APP', 'EMAIL', 'PUSH', 'SMS')`),
    )
    .addColumn('status', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('PENDING')
        .check(sql`status IN ('PENDING', 'SENT', 'FAILED', 'BOUNCED')`),
    )
    .addColumn('attempt_count', 'integer', (col) =>
      col
        .notNull()
        .defaultTo(0)
        .check(sql`attempt_count >= 0`),
    )
    .addColumn('last_error', 'text')
    .addColumn('sent_at', 'timestamptz')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // 21. user_notification_preferences
  await db.schema
    .createTable('user_notification_preferences')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('user_id', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('category', 'varchar(100)', (col) => col.notNull())
    .addColumn('channel', 'varchar(20)', (col) =>
      col.notNull().check(sql`channel IN ('IN_APP', 'EMAIL', 'PUSH', 'SMS')`),
    )
    .addColumn('is_enabled', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addUniqueConstraint('uq_user_notif_prefs', ['user_id', 'category', 'channel'])
    .execute();

  // 22. announcements
  await db.schema
    .createTable('announcements')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('author_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('restrict'),
    )
    .addColumn('title', 'varchar(255)', (col) => col.notNull())
    .addColumn('content', 'text', (col) => col.notNull())
    .addColumn('priority', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('NORMAL')
        .check(sql`priority IN ('NORMAL', 'URGENT', 'EMERGENCY')`),
    )
    .addColumn('target_audience', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('ALL')
        .check(sql`target_audience IN ('ALL', 'STUDENTS_ONLY', 'STAFF_ONLY')`),
    )
    .addColumn('target_campus_id', 'uuid', (col) =>
      col.references('campuses.id').onDelete('set null'),
    )
    .addColumn('published_at', 'timestamptz')
    .addColumn('expires_at', 'timestamptz')
    .addColumn('is_pinned', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_announcements_active_published')
    .on('announcements')
    .columns(['is_active', 'published_at', 'priority'])
    .execute();

  // 23. emergency_events
  await db.schema
    .createTable('emergency_events')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('user_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('restrict'),
    )
    .addColumn('status', 'varchar(30)', (col) =>
      col
        .notNull()
        .defaultTo('TRIGGERED')
        .check(
          sql`status IN ('TRIGGERED', 'ACKNOWLEDGED', 'DISPATCHED', 'RESOLVED', 'FALSE_ALARM', 'CLOSED')`,
        ),
    )
    .addColumn('gps_latitude', 'numeric(10, 7)', (col) =>
      col.check(sql`gps_latitude IS NULL OR (gps_latitude >= -90 AND gps_latitude <= 90)`),
    )
    .addColumn('gps_longitude', 'numeric(10, 7)', (col) =>
      col.check(sql`gps_longitude IS NULL OR (gps_longitude >= -180 AND gps_longitude <= 180)`),
    )
    .addColumn('location_description', 'text')
    .addColumn('device_telemetry', 'jsonb')
    .addColumn('triggered_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('acknowledged_at', 'timestamptz')
    .addColumn('acknowledged_by_id', 'uuid', (col) =>
      col.references('users.id').onDelete('set null'),
    )
    .addColumn('resolved_at', 'timestamptz')
    .addColumn('resolution_notes', 'text')
    .execute();

  await db.schema
    .createIndex('idx_emergency_events_status')
    .on('emergency_events')
    .columns(['status', 'triggered_at'])
    .execute();

  // 24. emergency_delivery_attempts
  await db.schema
    .createTable('emergency_delivery_attempts')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('emergency_event_id', 'uuid', (col) =>
      col.notNull().references('emergency_events.id').onDelete('cascade'),
    )
    .addColumn('target_system', 'varchar(50)', (col) =>
      col
        .notNull()
        .check(sql`target_system IN ('SECURITY_SMS', 'SECURITY_WEBHOOK', 'CAMPUS_POLICE')`),
    )
    .addColumn('status', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('QUEUED')
        .check(sql`status IN ('QUEUED', 'DELIVERED', 'FAILED')`),
    )
    .addColumn('retry_count', 'integer', (col) =>
      col
        .notNull()
        .defaultTo(0)
        .check(sql`retry_count >= 0`),
    )
    .addColumn('error_message', 'text')
    .addColumn('dispatched_at', 'timestamptz')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_emergency_delivery_event')
    .on('emergency_delivery_attempts')
    .column('emergency_event_id')
    .execute();

  // 25. emergency_audit_logs
  await db.schema
    .createTable('emergency_audit_logs')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('emergency_event_id', 'uuid', (col) =>
      col.notNull().references('emergency_events.id').onDelete('cascade'),
    )
    .addColumn('actor_id', 'uuid', (col) => col.references('users.id').onDelete('set null'))
    .addColumn('action', 'varchar(100)', (col) => col.notNull())
    .addColumn('details', 'text')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_emergency_audit_event')
    .on('emergency_audit_logs')
    .columns(['emergency_event_id', 'created_at'])
    .execute();

  // 26. lost_found_items
  await db.schema
    .createTable('lost_found_items')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('reporter_id', 'uuid', (col) =>
      col.notNull().references('users.id').onDelete('restrict'),
    )
    .addColumn('item_type', 'varchar(10)', (col) =>
      col.notNull().check(sql`item_type IN ('LOST', 'FOUND')`),
    )
    .addColumn('category_id', 'uuid', (col) =>
      col.references('issue_categories.id').onDelete('set null'),
    )
    .addColumn('title', 'varchar(255)', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull())
    .addColumn('location_found_id', 'uuid', (col) =>
      col.references('rooms_areas.id').onDelete('set null'),
    )
    .addColumn('photo_storage_key', 'varchar(500)')
    .addColumn('status', 'varchar(30)', (col) =>
      col
        .notNull()
        .defaultTo('OPEN')
        .check(sql`status IN ('OPEN', 'CLAIMED', 'MODERATED_HIDDEN', 'RETURNED')`),
    )
    .addColumn('claimant_id', 'uuid', (col) => col.references('users.id').onDelete('set null'))
    .addColumn('claim_notes', 'text')
    .addColumn('claim_approved_by_id', 'uuid', (col) =>
      col.references('users.id').onDelete('set null'),
    )
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('resolved_at', 'timestamptz')
    .execute();

  await db.schema
    .createIndex('idx_lost_found_status_type')
    .on('lost_found_items')
    .columns(['status', 'item_type', 'created_at'])
    .execute();

  // 27. campus_services
  await db.schema
    .createTable('campus_services')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('name', 'varchar(255)', (col) => col.notNull())
    .addColumn('category', 'varchar(50)', (col) =>
      col
        .notNull()
        .check(
          sql`category IN ('HEALTH', 'SECURITY', 'IT_SUPPORT', 'FACILITIES', 'STUDENT_AFFAIRS')`,
        ),
    )
    .addColumn('description', 'text', (col) => col.notNull())
    .addColumn('contact_phone', 'varchar(50)')
    .addColumn('contact_email', 'varchar(255)')
    .addColumn('physical_location_id', 'uuid', (col) =>
      col.references('rooms_areas.id').onDelete('set null'),
    )
    .addColumn('operating_hours', 'jsonb')
    .addColumn('display_order', 'integer', (col) => col.notNull().defaultTo(0))
    .addColumn('is_active', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_campus_services_category')
    .on('campus_services')
    .columns(['category', 'is_active', 'display_order'])
    .execute();

  // 28. audit_logs
  await db.schema
    .createTable('audit_logs')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('actor_id', 'uuid', (col) => col.references('users.id').onDelete('set null'))
    .addColumn('actor_role', 'varchar(50)')
    .addColumn('action_type', 'varchar(100)', (col) => col.notNull())
    .addColumn('entity_type', 'varchar(100)', (col) => col.notNull())
    .addColumn('entity_id', 'uuid', (col) => col.notNull())
    .addColumn('trace_id', 'varchar(100)')
    .addColumn('client_ip', 'varchar(50)')
    .addColumn('user_agent', 'text')
    .addColumn('metadata_before', 'jsonb')
    .addColumn('metadata_after', 'jsonb')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  await db.schema
    .createIndex('idx_audit_logs_entity')
    .on('audit_logs')
    .columns(['entity_type', 'entity_id', 'created_at'])
    .execute();

  await db.schema
    .createIndex('idx_audit_logs_actor')
    .on('audit_logs')
    .columns(['actor_id', 'created_at'])
    .execute();

  // 29. institutional_configurations
  await db.schema
    .createTable('institutional_configurations')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('config_key', 'varchar(100)', (col) => col.notNull().unique())
    .addColumn('config_value', 'jsonb', (col) => col.notNull())
    .addColumn('description', 'text')
    .addColumn('updated_by_id', 'uuid', (col) => col.references('users.id').onDelete('set null'))
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // 30. outbox_events
  await db.schema
    .createTable('outbox_events')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('event_type', 'varchar(100)', (col) => col.notNull())
    .addColumn('aggregate_type', 'varchar(100)', (col) => col.notNull())
    .addColumn('aggregate_id', 'uuid', (col) => col.notNull())
    .addColumn('payload', 'jsonb', (col) => col.notNull())
    .addColumn('status', 'varchar(20)', (col) =>
      col
        .notNull()
        .defaultTo('PENDING')
        .check(sql`status IN ('PENDING', 'PROCESSING', 'PUBLISHED', 'FAILED')`),
    )
    .addColumn('retry_count', 'integer', (col) =>
      col
        .notNull()
        .defaultTo(0)
        .check(sql`retry_count >= 0`),
    )
    .addColumn('next_retry_at', 'timestamptz')
    .addColumn('locked_at', 'timestamptz')
    .addColumn('locked_by', 'varchar(100)')
    .addColumn('error_details', 'text')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('processed_at', 'timestamptz')
    .execute();

  await db.schema
    .createIndex('idx_outbox_unprocessed')
    .on('outbox_events')
    .columns(['status', 'next_retry_at', 'created_at'])
    .execute();

  // 31. idempotency_records
  await db.schema
    .createTable('idempotency_records')
    .addColumn('key', 'varchar(255)', (col) => col.primaryKey())
    .addColumn('user_id', 'uuid', (col) => col.notNull().references('users.id').onDelete('cascade'))
    .addColumn('response_status', 'integer', (col) => col.notNull())
    .addColumn('response_payload', 'jsonb', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('expires_at', 'timestamptz', (col) => col.notNull())
    .execute();

  await db.schema
    .createIndex('idx_idempotency_expires')
    .on('idempotency_records')
    .column('expires_at')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('idempotency_records').ifExists().execute();
  await db.schema.dropTable('outbox_events').ifExists().execute();
  await db.schema.dropTable('institutional_configurations').ifExists().execute();
  await db.schema.dropTable('audit_logs').ifExists().execute();
  await db.schema.dropTable('campus_services').ifExists().execute();
  await db.schema.dropTable('lost_found_items').ifExists().execute();
  await db.schema.dropTable('emergency_audit_logs').ifExists().execute();
  await db.schema.dropTable('emergency_delivery_attempts').ifExists().execute();
  await db.schema.dropTable('emergency_events').ifExists().execute();
  await db.schema.dropTable('announcements').ifExists().execute();
  await db.schema.dropTable('user_notification_preferences').ifExists().execute();
  await db.schema.dropTable('notification_delivery_attempts').ifExists().execute();
  await db.schema.dropTable('notifications').ifExists().execute();
  await db.schema.dropTable('report_media').ifExists().execute();
  await db.schema.dropTable('report_progress_notes').ifExists().execute();
  await db.schema.dropTable('report_assignment_history').ifExists().execute();
  await db.schema.dropTable('report_status_history').ifExists().execute();
  await db.schema.dropTable('reports').ifExists().execute();
  await db.schema.dropTable('issue_priorities').ifExists().execute();
  await db.schema.dropTable('issue_categories').ifExists().execute();
  await db.schema.dropTable('rooms_areas').ifExists().execute();
  await db.schema.dropTable('floors').ifExists().execute();
  await db.schema.dropTable('buildings').ifExists().execute();
  await db.schema.dropTable('campuses').ifExists().execute();
  await db.schema.dropTable('staff_department_scopes').ifExists().execute();
  await db.schema.dropTable('department_memberships').ifExists().execute();
  await db.schema.dropTable('departments').ifExists().execute();
  await db.schema.dropTable('staff_profiles').ifExists().execute();
  await db.schema.dropTable('student_profiles').ifExists().execute();
  await db.schema.dropTable('auth_identities').ifExists().execute();
  await db.schema.dropTable('users').ifExists().execute();
}
