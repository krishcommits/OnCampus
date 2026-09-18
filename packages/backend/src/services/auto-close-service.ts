import { Kysely, sql } from 'kysely';
import { Database } from '../db/types.js';
import { generateUuidV7, getDb } from '../db/client.js';

export interface AutoCloseResult {
  processedCount: number;
  closedReportIds: string[];
  autoCloseDays: number;
}

export class AutoCloseService {
  constructor(private customDb?: Kysely<Database> | null) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  async getAutoCloseDays(): Promise<number> {
    const config = await this.db
      .selectFrom('institutional_configurations')
      .where('config_key', '=', 'AUTO_CLOSE_DAYS')
      .selectAll()
      .executeTakeFirst();

    if (config && config.config_value !== null && config.config_value !== undefined) {
      const val = Number(config.config_value);
      if (!isNaN(val) && val > 0) {
        return val;
      }
    }

    return 7; // Default 7 days
  }

  async processAutoClose(overrideDays?: number): Promise<AutoCloseResult> {
    const autoCloseDays = overrideDays !== undefined ? overrideDays : await this.getAutoCloseDays();
    const thresholdDate = new Date(Date.now() - autoCloseDays * 24 * 60 * 60 * 1000);

    // Find candidate reports that are RESOLVED, past threshold, and not yet closed
    const candidates = await this.db
      .selectFrom('reports')
      .where('current_status', '=', 'RESOLVED')
      .where('resolved_at', '<=', thresholdDate)
      .where('closed_at', 'is', null)
      .where('auto_closed_at', 'is', null)
      .select(['id', 'version', 'resolved_at', 'reporter_id', 'tracking_number'])
      .execute();

    const closedReportIds: string[] = [];

    for (const report of candidates) {
      await this.db.transaction().execute(async (trx) => {
        // Optimistically update candidate only if it remains RESOLVED
        const updateResult = await trx
          .updateTable('reports')
          .set({
            current_status: 'CLOSED',
            closed_at: sql`CURRENT_TIMESTAMP`,
            auto_closed_at: sql`CURRENT_TIMESTAMP`,
            updated_at: sql`CURRENT_TIMESTAMP`,
            version: sql`version + 1`,
          })
          .where('id', '=', report.id)
          .where('current_status', '=', 'RESOLVED')
          .executeTakeFirst();

        if (Number(updateResult.numUpdatedRows) > 0) {
          closedReportIds.push(report.id);

          // 1. Record immutable status history entry
          const historyId = generateUuidV7();
          await trx
            .insertInto('report_status_history')
            .values({
              id: historyId,
              report_id: report.id,
              from_status: 'RESOLVED',
              to_status: 'CLOSED',
              actor_id: null,
              actor_role: 'SYSTEM',
              transition_reason: 'Automatic closure after unconfirmed resolution period',
              is_automatic: true,
            })
            .execute();

          // 2. Insert transactional outbox event
          const outboxId = generateUuidV7();
          await trx
            .insertInto('outbox_events')
            .values({
              id: outboxId,
              event_type: 'REPORT_CLOSED',
              aggregate_type: 'report',
              aggregate_id: report.id,
              payload: sql`${JSON.stringify({
                reportId: report.id,
                autoClosed: true,
                isAutomatic: true,
                previousStatus: 'RESOLVED',
                autoClosedAt: new Date().toISOString(),
              })}::jsonb`,
              status: 'PENDING',
            })
            .execute();

          // 3. Insert audit log
          const auditId = generateUuidV7();
          await trx
            .insertInto('audit_logs')
            .values({
              id: auditId,
              actor_id: null,
              actor_role: 'SYSTEM',
              action_type: 'REPORT_AUTO_CLOSED',
              entity_type: 'report',
              entity_id: report.id,
              metadata_after: sql`${JSON.stringify({
                toStatus: 'CLOSED',
                isAutomatic: true,
                previousStatus: 'RESOLVED',
              })}::jsonb`,
            })
            .execute();

          // 4. In-app student notification
          if (report.reporter_id) {
            const notifId = generateUuidV7();
            await trx
              .insertInto('notifications')
              .values({
                id: notifId,
                recipient_id: report.reporter_id,
                event_type: 'REPORT_STATUS_CHANGED',
                title: 'Complaint Closed',
                body: `Your complaint ${report.tracking_number} has been closed automatically.`,
                action_url: '/reports',
                is_read: false,
              })
              .execute();
          }
        }
      });
    }

    return {
      processedCount: closedReportIds.length,
      closedReportIds,
      autoCloseDays,
    };
  }
}
