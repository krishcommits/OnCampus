import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { ReportFilterQuerySchema } from '@oncampus/shared';
import { AuthMiddleware } from '../auth/middleware.js';
import { ReportService } from '../services/report-service.js';

export interface StaffReportRoutesOptions {
  reportService: ReportService;
  authMiddleware: AuthMiddleware;
}

export const staffReportRoutes: FastifyPluginAsync<StaffReportRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: StaffReportRoutesOptions,
): Promise<void> => {
  const { reportService, authMiddleware } = opts;

  // 1. List reports assigned directly to the authenticated staff member
  fastify.get(
    '/staff/reports',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')] },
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

      const result = await reportService.listReports(request.user!, parsed.data, 'STAFF_ASSIGNED');
      return reply.code(200).send(result);
    },
  );

  // 2. List department queue reports for a specific department
  fastify.get(
    '/staff/departments/:id/reports',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')] },
    async (request, reply) => {
      const { id: departmentId } = request.params as { id: string };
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

      const user = request.user!;

      // If user is STAFF, verify they hold membership or scope in this department
      if (user.role !== 'ADMIN') {
        const hasAccess = await reportService.checkStaffDepartmentAccess(user.id, departmentId);
        if (!hasAccess) {
          return reply.code(403).send({
            error: {
              code: 'FORBIDDEN',
              message: 'You do not have access to this department queue.',
            },
          });
        }
      }

      const result = await reportService.listReports(
        user,
        parsed.data,
        'STAFF_DEPARTMENT',
        departmentId,
      );
      return reply.code(200).send(result);
    },
  );
};
