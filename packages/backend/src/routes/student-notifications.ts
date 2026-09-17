import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { Kysely } from 'kysely';
import { Database } from '../db/types.js';
import { AuthMiddleware } from '../auth/middleware.js';
import { getDb } from '../db/client.js';

export interface NotificationRoutesOptions {
  authMiddleware: AuthMiddleware;
  db?: Kysely<Database>;
}

const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const studentNotificationRoutes: FastifyPluginAsync<NotificationRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: NotificationRoutesOptions,
): Promise<void> => {
  const { authMiddleware, db = getDb() } = opts;

  // 1. GET /api/v1/notifications
  fastify.get(
    '/notifications',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const user = request.user!;
      try {
        const notifications = await db
          .selectFrom('notifications')
          .where('recipient_id', '=', user.id)
          .selectAll()
          .orderBy('created_at', 'desc')
          .limit(30)
          .execute();

        const unreadCount = notifications.filter((n) => !n.is_read).length;

        return reply.code(200).send({
          data: {
            unreadCount,
            notifications: notifications.map((n) => ({
              id: n.id,
              eventType: n.event_type,
              title: n.title,
              body: n.body,
              actionUrl: n.action_url,
              isRead: n.is_read,
              readAt: n.read_at ? n.read_at.toISOString() : null,
              createdAt: n.created_at.toISOString(),
            })),
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch notifications';
        return reply.code(500).send({
          error: {
            code: 'NOTIFICATIONS_ERROR',
            message: msg,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 2. PATCH /api/v1/notifications/:id/read
  fastify.patch(
    '/notifications/:id/read',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const user = request.user!;
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid notification ID format (must be a valid UUID)',
            details: paramResult.error.format(),
            requestId: request.id,
          },
        });
      }
      const { id } = paramResult.data;

      try {
        await db
          .updateTable('notifications')
          .set({
            is_read: true,
            read_at: new Date(),
          })
          .where('id', '=', id)
          .where('recipient_id', '=', user.id)
          .execute();

        return reply.code(200).send({ data: { success: true } });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to mark notification as read';
        return reply.code(500).send({
          error: {
            code: 'NOTIFICATION_UPDATE_ERROR',
            message: msg,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 3. POST /api/v1/notifications/mark-all-read
  fastify.post(
    '/notifications/mark-all-read',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const user = request.user!;

      try {
        await db
          .updateTable('notifications')
          .set({
            is_read: true,
            read_at: new Date(),
          })
          .where('recipient_id', '=', user.id)
          .where('is_read', '=', false)
          .execute();

        return reply.code(200).send({ data: { success: true } });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to mark all notifications as read';
        return reply.code(500).send({
          error: {
            code: 'NOTIFICATION_UPDATE_ERROR',
            message: msg,
            requestId: request.id,
          },
        });
      }
    },
  );
};
