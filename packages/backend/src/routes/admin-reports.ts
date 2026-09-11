import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ReportFilterQuerySchema } from '@oncampus/shared';
import { AuthMiddleware } from '../auth/middleware.js';
import { ReportService } from '../services/report-service.js';

export interface AdminReportRoutesOptions {
  reportService: ReportService;
  authMiddleware: AuthMiddleware;
}

export const adminReportRoutes: FastifyPluginAsync<AdminReportRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: AdminReportRoutesOptions,
): Promise<void> => {
  const { reportService, authMiddleware } = opts;

  // 1. Global report list & filter across all departments and campuses
  fastify.get(
    '/admin/reports',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const parsed = ReportFilterQuerySchema.safeParse(request.query);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters',
            details: parsed.error.format(),
          },
        });
      }

      const result = await reportService.listReports(request.user!, parsed.data, 'ADMIN_GLOBAL');
      return reply.code(200).send(result);
    },
  );
};
