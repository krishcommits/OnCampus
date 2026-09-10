import { Generated } from 'kysely';

export type UserRole = 'STUDENT' | 'STAFF' | 'ADMIN';
export type VisibilityScope = 'PUBLIC' | 'INTERNAL';
export type UploadStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type QuarantineStatus = 'CLEAN' | 'SUSPICIOUS' | 'QUARANTINED';
export type RetentionStatus = 'ACTIVE' | 'SCHEDULED_DELETION' | 'DELETED';
export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'PUSH' | 'SMS';
export type DeliveryStatus = 'PENDING' | 'SENT' | 'FAILED' | 'BOUNCED';
export type AnnouncementPriority = 'NORMAL' | 'URGENT' | 'EMERGENCY';
export type TargetAudience = 'ALL' | 'STUDENTS_ONLY' | 'STAFF_ONLY';
export type EmergencyStatus =
  'TRIGGERED' | 'ACKNOWLEDGED' | 'DISPATCHED' | 'RESOLVED' | 'FALSE_ALARM' | 'CLOSED';
export type EmergencyTargetSystem = 'SECURITY_SMS' | 'SECURITY_WEBHOOK' | 'CAMPUS_POLICE';
export type EmergencyAttemptStatus = 'QUEUED' | 'DELIVERED' | 'FAILED';
export type LostFoundType = 'LOST' | 'FOUND';
export type LostFoundStatus = 'OPEN' | 'CLAIMED' | 'MODERATED_HIDDEN' | 'RETURNED';
export type ServiceCategory =
  'HEALTH' | 'SECURITY' | 'IT_SUPPORT' | 'FACILITIES' | 'STUDENT_AFFAIRS';
export type OutboxStatus = 'PENDING' | 'PROCESSING' | 'PUBLISHED' | 'FAILED';

export interface UsersTable {
  id: string; // UUIDv7
  role: UserRole;
  email: string;
  full_name: string;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface AuthIdentitiesTable {
  id: string; // UUIDv7
  user_id: string;
  provider_name: string;
  provider_subject_id: string;
  password_hash: string | null;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface StudentProfilesTable {
  user_id: string;
  student_id_number: string;
  academic_department: string | null;
  enrollment_year: number | null;
  phone_number: string | null;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface StaffProfilesTable {
  user_id: string;
  employee_id_number: string;
  office_location: string | null;
  title: string | null;
  operational_status: Generated<string>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface DepartmentsTable {
  id: string; // UUIDv7
  name: string;
  code: string;
  routing_email: string | null;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface DepartmentMembershipsTable {
  id: string; // UUIDv7
  user_id: string;
  department_id: string;
  is_primary: Generated<boolean>;
  created_at: Generated<Date>;
}

export interface StaffDepartmentScopesTable {
  id: string; // UUIDv7
  user_id: string;
  department_id: string;
  can_assign_reports: Generated<boolean>;
  can_view_department_analytics: Generated<boolean>;
  can_manage_department_staff: Generated<boolean>;
  created_at: Generated<Date>;
}

export interface CampusesTable {
  id: string; // UUIDv7
  name: string;
  code: string | null;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface BuildingsTable {
  id: string; // UUIDv7
  campus_id: string;
  name: string;
  code: string | null;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface FloorsTable {
  id: string; // UUIDv7
  building_id: string;
  floor_number: number;
  name: string;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface RoomsAreasTable {
  id: string; // UUIDv7
  floor_id: string;
  name: string;
  room_number: string | null;
  area_type: string | null;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface IssueCategoriesTable {
  id: string; // UUIDv7
  name: string;
  description: string | null;
  icon: string | null;
  default_department_id: string | null;
  display_order: Generated<number>;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface IssuePrioritiesTable {
  id: string; // UUIDv7
  code: string;
  name: string;
  rank_order: number;
  description: string | null;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface ReportsTable {
  id: string; // UUIDv7
  tracking_number: string;
  reporter_id: string;
  category_id: string;
  category_snapshot: string;
  priority_id: string;
  priority_snapshot: string;
  room_area_id: string;
  location_snapshot: string;
  gps_latitude: number | null;
  gps_longitude: number | null;
  department_id: string | null;
  assigned_staff_id: string | null;
  title: string;
  description: string;
  current_status: Generated<string>;
  version: Generated<number>;
  created_at: Generated<Date>;
  acknowledged_at: Date | null;
  assigned_at: Date | null;
  in_progress_at: Date | null;
  resolved_at: Date | null;
  closed_at: Date | null;
  auto_closed_at: Date | null;
  reopened_at: Date | null;
  updated_at: Generated<Date>;
}

export interface ReportStatusHistoryTable {
  id: string; // UUIDv7
  report_id: string;
  from_status: string | null;
  to_status: string;
  actor_id: string | null;
  actor_role: string | null;
  transition_reason: string | null;
  is_automatic: Generated<boolean>;
  created_at: Generated<Date>;
}

export interface ReportAssignmentHistoryTable {
  id: string; // UUIDv7
  report_id: string;
  previous_department_id: string | null;
  new_department_id: string | null;
  previous_staff_id: string | null;
  new_staff_id: string | null;
  assigned_by_id: string;
  reassignment_reason: string | null;
  assigned_at: Generated<Date>;
}

export interface ReportProgressNotesTable {
  id: string; // UUIDv7
  report_id: string;
  author_id: string;
  author_role: string;
  note_text: string;
  visibility_scope: Generated<VisibilityScope>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface ReportMediaTable {
  id: string; // UUIDv7
  report_id: string | null;
  uploader_id: string;
  storage_bucket: string;
  storage_key: string;
  original_file_name: string;
  mime_type: string;
  file_size_bytes: number;
  sha256_checksum: string | null;
  upload_status: Generated<UploadStatus>;
  quarantine_status: Generated<QuarantineStatus>;
  retention_status: Generated<RetentionStatus>;
  created_at: Generated<Date>;
  deleted_at: Date | null;
}

export interface NotificationsTable {
  id: string; // UUIDv7
  recipient_id: string;
  event_type: string;
  title: string;
  body: string;
  action_url: string | null;
  is_read: Generated<boolean>;
  read_at: Date | null;
  created_at: Generated<Date>;
}

export interface NotificationDeliveryAttemptsTable {
  id: string; // UUIDv7
  notification_id: string;
  channel: NotificationChannel;
  status: Generated<DeliveryStatus>;
  attempt_count: Generated<number>;
  last_error: string | null;
  sent_at: Date | null;
  created_at: Generated<Date>;
}

export interface UserNotificationPreferencesTable {
  id: string; // UUIDv7
  user_id: string;
  category: string;
  channel: NotificationChannel;
  is_enabled: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface AnnouncementsTable {
  id: string; // UUIDv7
  author_id: string;
  title: string;
  content: string;
  priority: Generated<AnnouncementPriority>;
  target_audience: Generated<TargetAudience>;
  target_campus_id: string | null;
  published_at: Date | null;
  expires_at: Date | null;
  is_pinned: Generated<boolean>;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface EmergencyEventsTable {
  id: string; // UUIDv7
  user_id: string;
  status: Generated<EmergencyStatus>;
  gps_latitude: number | null;
  gps_longitude: number | null;
  location_description: string | null;
  device_telemetry: unknown | null;
  triggered_at: Generated<Date>;
  acknowledged_at: Date | null;
  acknowledged_by_id: string | null;
  resolved_at: Date | null;
  resolution_notes: string | null;
}

export interface EmergencyDeliveryAttemptsTable {
  id: string; // UUIDv7
  emergency_event_id: string;
  target_system: EmergencyTargetSystem;
  status: Generated<EmergencyAttemptStatus>;
  retry_count: Generated<number>;
  error_message: string | null;
  dispatched_at: Date | null;
  created_at: Generated<Date>;
}

export interface EmergencyAuditLogsTable {
  id: string; // UUIDv7
  emergency_event_id: string;
  actor_id: string | null;
  action: string;
  details: string | null;
  created_at: Generated<Date>;
}

export interface LostFoundItemsTable {
  id: string; // UUIDv7
  reporter_id: string;
  item_type: LostFoundType;
  category_id: string | null;
  title: string;
  description: string;
  location_found_id: string | null;
  photo_storage_key: string | null;
  status: Generated<LostFoundStatus>;
  claimant_id: string | null;
  claim_notes: string | null;
  claim_approved_by_id: string | null;
  created_at: Generated<Date>;
  resolved_at: Date | null;
}

export interface CampusServicesTable {
  id: string; // UUIDv7
  name: string;
  category: ServiceCategory;
  description: string;
  contact_phone: string | null;
  contact_email: string | null;
  physical_location_id: string | null;
  operating_hours: unknown | null;
  display_order: Generated<number>;
  is_active: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface AuditLogsTable {
  id: string; // UUIDv7
  actor_id: string | null;
  actor_role: string | null;
  action_type: string;
  entity_type: string;
  entity_id: string;
  trace_id: string | null;
  client_ip: string | null;
  user_agent: string | null;
  metadata_before: unknown | null;
  metadata_after: unknown | null;
  created_at: Generated<Date>;
}

export interface InstitutionalConfigurationsTable {
  id: string; // UUIDv7
  config_key: string;
  config_value: unknown;
  description: string | null;
  updated_by_id: string | null;
  updated_at: Generated<Date>;
}

export interface OutboxEventsTable {
  id: string; // UUIDv7
  event_type: string;
  aggregate_type: string;
  aggregate_id: string;
  payload: unknown;
  status: Generated<OutboxStatus>;
  retry_count: Generated<number>;
  next_retry_at: Date | null;
  locked_at: Date | null;
  locked_by: string | null;
  error_details: string | null;
  created_at: Generated<Date>;
  processed_at: Date | null;
}

export interface IdempotencyRecordsTable {
  key: string;
  user_id: string;
  response_status: number;
  response_payload: unknown;
  created_at: Generated<Date>;
  expires_at: Date;
}

export interface Database {
  users: UsersTable;
  auth_identities: AuthIdentitiesTable;
  student_profiles: StudentProfilesTable;
  staff_profiles: StaffProfilesTable;
  departments: DepartmentsTable;
  department_memberships: DepartmentMembershipsTable;
  staff_department_scopes: StaffDepartmentScopesTable;
  campuses: CampusesTable;
  buildings: BuildingsTable;
  floors: FloorsTable;
  rooms_areas: RoomsAreasTable;
  issue_categories: IssueCategoriesTable;
  issue_priorities: IssuePrioritiesTable;
  reports: ReportsTable;
  report_status_history: ReportStatusHistoryTable;
  report_assignment_history: ReportAssignmentHistoryTable;
  report_progress_notes: ReportProgressNotesTable;
  report_media: ReportMediaTable;
  notifications: NotificationsTable;
  notification_delivery_attempts: NotificationDeliveryAttemptsTable;
  user_notification_preferences: UserNotificationPreferencesTable;
  announcements: AnnouncementsTable;
  emergency_events: EmergencyEventsTable;
  emergency_delivery_attempts: EmergencyDeliveryAttemptsTable;
  emergency_audit_logs: EmergencyAuditLogsTable;
  lost_found_items: LostFoundItemsTable;
  campus_services: CampusServicesTable;
  audit_logs: AuditLogsTable;
  institutional_configurations: InstitutionalConfigurationsTable;
  outbox_events: OutboxEventsTable;
  idempotency_records: IdempotencyRecordsTable;
}
