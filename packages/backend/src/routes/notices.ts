import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { Kysely } from 'kysely';
import { Database } from '../db/types.js';
import { AuthMiddleware } from '../auth/middleware.js';
import { getDb } from '../db/client.js';

export interface NoticeRoutesOptions {
  authMiddleware: AuthMiddleware;
  db?: Kysely<Database>;
}

export const noticeRoutes: FastifyPluginAsync<NoticeRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: NoticeRoutesOptions,
): Promise<void> => {
  const { authMiddleware, db = getDb() } = opts;

  // GET /api/v1/notices (Student / Authenticated)
  fastify.get(
    '/notices',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      try {
        const notices = await db
          .selectFrom('announcements')
          .where('is_active', '=', true)
          .where((eb) =>
            eb.or([
              eb('target_audience', '=', 'ALL'),
              eb('target_audience', '=', 'STUDENTS_ONLY'),
            ]),
          )
          .selectAll()
          .orderBy('is_pinned', 'desc')
          .orderBy('created_at', 'desc')
          .execute();

        return reply.code(200).send({
          data: notices.map((n) => ({
            id: n.id,
            title: n.title,
            content: n.content,
            priority: n.priority,
            targetAudience: n.target_audience,
            isPinned: n.is_pinned,
            publishedAt: n.published_at ? n.published_at.toISOString() : n.created_at.toISOString(),
            createdAt: n.created_at.toISOString(),
          })),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch notices';
        return reply.code(500).send({
          error: {
            code: 'NOTICES_ERROR',
            message: msg,
            requestId: request.id,
          },
        });
      }
    },
  );
};
