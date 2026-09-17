import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { Kysely } from 'kysely';
import { Database, LostFoundType } from '../db/types.js';
import { AuthMiddleware } from '../auth/middleware.js';
import { getDb, generateUuidV7 } from '../db/client.js';

export interface LostFoundRoutesOptions {
  authMiddleware: AuthMiddleware;
  db?: Kysely<Database>;
}

const CreateLostFoundSchema = z.object({
  itemType: z.enum(['LOST', 'FOUND']),
  title: z.string().min(3).max(150),
  description: z.string().min(5).max(1000),
  location: z.string().min(2).max(150),
  contactInfo: z.string().max(200).optional(),
});

const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const lostFoundRoutes: FastifyPluginAsync<LostFoundRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: LostFoundRoutesOptions,
): Promise<void> => {
  const { authMiddleware, db = getDb() } = opts;

  // 1. GET /api/v1/lost-found (List open lost & found items)
  fastify.get(
    '/lost-found',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const { type } = request.query as { type?: LostFoundType };

      try {
        let query = db
          .selectFrom('lost_found_items')
          .innerJoin('users', 'users.id', 'lost_found_items.reporter_id')
          .where('lost_found_items.status', '=', 'OPEN')
          .select([
            'lost_found_items.id',
            'lost_found_items.reporter_id',
            'lost_found_items.item_type',
            'lost_found_items.title',
            'lost_found_items.description',
            'lost_found_items.claim_notes as location',
            'lost_found_items.photo_storage_key as contact_info',
            'lost_found_items.status',
            'lost_found_items.created_at',
            'users.full_name as reporter_name',
          ]);

        if (type === 'LOST' || type === 'FOUND') {
          query = query.where('lost_found_items.item_type', '=', type);
        }

        const items = await query.orderBy('lost_found_items.created_at', 'desc').limit(50).execute();

        return reply.code(200).send({
          data: items.map((item) => ({
            id: item.id,
            itemType: item.item_type,
            title: item.title,
            description: item.description,
            location: item.location || 'Campus area',
            contactInfo: item.contact_info || null,
            status: item.status,
            reporterName: item.reporter_name,
            isOwn: item.reporter_id === request.user!.id,
            createdAt: item.created_at.toISOString(),
          })),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch lost and found items';
        return reply.code(500).send({
          error: {
            code: 'LOST_FOUND_ERROR',
            message: msg,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 2. POST /api/v1/lost-found (Create a lost or found report)
  fastify.post(
    '/lost-found',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const user = request.user!;
      const parsed = CreateLostFoundSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid payload for lost and found item',
            details: parsed.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const id = generateUuidV7();
        await db
          .insertInto('lost_found_items')
          .values({
            id,
            reporter_id: user.id,
            item_type: parsed.data.itemType,
            title: parsed.data.title,
            description: parsed.data.description,
            claim_notes: parsed.data.location,
            photo_storage_key: parsed.data.contactInfo || null,
            status: 'OPEN',
          })
          .execute();

        // Create in-app confirmation notification for reporter
        const notifId = generateUuidV7();
        await db
          .insertInto('notifications')
          .values({
            id: notifId,
            recipient_id: user.id,
            event_type: parsed.data.itemType === 'LOST' ? 'LOST_ITEM_POSTED' : 'FOUND_ITEM_POSTED',
            title: `${parsed.data.itemType === 'LOST' ? 'Lost' : 'Found'} Item Posted`,
            body: `Your ${parsed.data.itemType.toLowerCase()} item "${parsed.data.title}" has been posted successfully.`,
            action_url: '/explore',
            is_read: false,
          })
          .execute();

        return reply.code(201).send({
          data: {
            id,
            itemType: parsed.data.itemType,
            title: parsed.data.title,
            description: parsed.data.description,
            location: parsed.data.location,
            status: 'OPEN',
            createdAt: new Date().toISOString(),
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create lost/found item';
        return reply.code(500).send({
          error: {
            code: 'LOST_FOUND_CREATE_ERROR',
            message: msg,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 3. PATCH /api/v1/lost-found/:id/resolve (Resolve or claim)
  fastify.patch(
    '/lost-found/:id/resolve',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const user = request.user!;
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid item ID format (must be a valid UUID)',
            details: paramResult.error.format(),
            requestId: request.id,
          },
        });
      }
      const { id } = paramResult.data;

      try {
        const item = await db
          .selectFrom('lost_found_items')
          .where('id', '=', id)
          .selectAll()
          .executeTakeFirst();

        if (!item) {
          return reply.code(404).send({
            error: {
              code: 'NOT_FOUND',
              message: 'Item not found',
              requestId: request.id,
            },
          });
        }

        if (item.reporter_id !== user.id && user.role !== 'ADMIN') {
          return reply.code(403).send({
            error: {
              code: 'FORBIDDEN',
              message: 'You can only resolve your own items',
              requestId: request.id,
            },
          });
        }

        await db
          .updateTable('lost_found_items')
          .set({
            status: 'CLAIMED',
            resolved_at: new Date(),
          })
          .where('id', '=', id)
          .execute();

        // Create in-app notification for resolution
        const notifId = generateUuidV7();
        await db
          .insertInto('notifications')
          .values({
            id: notifId,
            recipient_id: item.reporter_id,
            event_type: 'LOST_FOUND_RESOLVED',
            title: 'Lost & Found Resolved',
            body: `Your post "${item.title}" has been marked as claimed/resolved.`,
            action_url: '/explore',
            is_read: false,
          })
          .execute();

        return reply.code(200).send({ data: { success: true } });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to resolve item';
        return reply.code(500).send({
          error: {
            code: 'LOST_FOUND_RESOLVE_ERROR',
            message: msg,
            requestId: request.id,
          },
        });
      }
    },
  );
};
