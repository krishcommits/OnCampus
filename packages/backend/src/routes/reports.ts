import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  CreateReportSchema,
  AcknowledgeReportSchema,
  AssignReportSchema,
  ReassignReportSchema,
  StartProgressSchema,
  ResolveReportSchema,
  ConfirmResolutionSchema,
  RejectResolutionSchema,
  CreateProgressNoteSchema,
  ReportFilterQuerySchema,
} from '@oncampus/shared';
import { AuthMiddleware } from '../auth/middleware.js';
import { ReportService } from '../services/report-service.js';
import { IdempotencyService } from '../services/idempotency-service.js';

interface RouteError extends Error {
  statusCode?: number;
  code?: string;
}

export interface ReportRoutesOptions {
  reportService: ReportService;
  idempotencyService: IdempotencyService;
  authMiddleware: AuthMiddleware;
}

export const reportRoutes: FastifyPluginAsync<ReportRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: ReportRoutesOptions,
): Promise<void> => {
  const { reportService, idempotencyService, authMiddleware } = opts;

  // 1. Create Report (Student / Authenticated) with Idempotency Support
  fastify.post(
    '/reports',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const parsed = CreateReportSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid report creation payload',
            details: parsed.error.format(),
          },
        });
      }

      const idempotencyKey = request.headers['idempotency-key'] as string | undefined;
      const user = request.user!;

      const fingerprint = IdempotencyService.computeFingerprint(
        user.id,
        request.method,
        request.url,
        request.body,
      );

      try {
        const result = await idempotencyService.execute(
          user.id,
          idempotencyKey,
          fingerprint,
          async () => {
            const report = await reportService.createReport(user, parsed.data);
            return {
              status: 201,
              payload: { data: report },
            };
          },
        );

        return reply.code(result.status).send(result.payload);
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.code === 'IDEMPOTENCY_KEY_REUSE_MISMATCH' || error.statusCode === 409) {
          return reply.code(409).send({
            error: {
              code: error.code || 'IDEMPOTENCY_KEY_REUSE_MISMATCH',
              message: error.message,
            },
          });
        }
        if (error.code === 'CLASSIFICATION_INVALID' || error.statusCode === 400) {
          return reply.code(400).send({
            error: {
              code: error.code || 'VALIDATION_ERROR',
              message: error.message,
            },
          });
        }
        if (error.statusCode === 403 || error.code === 'MEDIA_ATTACHMENT_FORBIDDEN') {
          return reply.code(403).send({
            error: {
              code: error.code || 'FORBIDDEN',
              message: error.message,
            },
          });
        }
        throw err;
      }
    },
  );

  // 2. List student's own reports
  fastify.get('/reports', { preHandler: [authMiddleware.authenticate] }, async (request, reply) => {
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

    const result = await reportService.listReports(request.user!, parsed.data, 'STUDENT_OWN');
    return reply.code(200).send(result);
  });

  // 3. Get Report Detail
  fastify.get(
    '/reports/:id',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };

      try {
        const report = await reportService.getReportById(request.user!, id);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 400 || error.code === 'VALIDATION_ERROR') {
          return reply.code(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: error.message,
            },
          });
        }
        if (error.statusCode === 404 || error.code === 'REPORT_NOT_FOUND') {
          return reply.code(404).send({
            error: {
              code: 'REPORT_NOT_FOUND',
              message: 'Report not found',
            },
          });
        }
        if (error.statusCode === 403 || error.code === 'FORBIDDEN') {
          return reply.code(403).send({
            error: {
              code: 'FORBIDDEN',
              message: error.message,
            },
          });
        }
        throw err;
      }
    },
  );

  // 4. Get Report Timeline
  fastify.get(
    '/reports/:id/timeline',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };

      try {
        const timeline = await reportService.getReportTimeline(request.user!, id);
        return reply.code(200).send({ data: timeline });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 400 || error.code === 'VALIDATION_ERROR') {
          return reply.code(400).send({
            error: {
              code: 'VALIDATION_ERROR',
              message: error.message,
            },
          });
        }
        if (error.statusCode === 404 || error.code === 'REPORT_NOT_FOUND') {
          return reply.code(404).send({
            error: {
              code: 'REPORT_NOT_FOUND',
              message: 'Report not found',
            },
          });
        }
        if (error.statusCode === 403 || error.code === 'FORBIDDEN') {
          return reply.code(403).send({
            error: {
              code: 'FORBIDDEN',
              message: error.message,
            },
          });
        }
        throw err;
      }
    },
  );

  // 5. Acknowledge Report
  fastify.post(
    '/reports/:id/acknowledge',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = AcknowledgeReportSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid acknowledge payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const report = await reportService.acknowledgeReport(request.user!, id, parsed.data);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 409 || error.code === 'OPTIMISTIC_LOCK_CONFLICT') {
          return reply.code(409).send({
            error: { code: 'OPTIMISTIC_LOCK_CONFLICT', message: error.message },
          });
        }
        if (error.statusCode === 400 || error.code === 'INVALID_STATE_TRANSITION') {
          return reply.code(400).send({
            error: { code: error.code || 'INVALID_STATE_TRANSITION', message: error.message },
          });
        }
        if (error.statusCode === 403 || error.code === 'FORBIDDEN') {
          return reply.code(403).send({
            error: { code: 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );

  // 6. Assign Report
  fastify.post(
    '/reports/:id/assign',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = AssignReportSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid assignment payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const report = await reportService.assignReport(request.user!, id, parsed.data);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 409 || error.code === 'OPTIMISTIC_LOCK_CONFLICT') {
          return reply.code(409).send({
            error: { code: 'OPTIMISTIC_LOCK_CONFLICT', message: error.message },
          });
        }
        if (error.statusCode === 400 || error.code === 'INVALID_STATE_TRANSITION') {
          return reply.code(400).send({
            error: { code: error.code || 'INVALID_STATE_TRANSITION', message: error.message },
          });
        }
        if (error.statusCode === 403 || error.code === 'FORBIDDEN') {
          return reply.code(403).send({
            error: { code: 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );

  // 7. Reassign Report
  fastify.post(
    '/reports/:id/reassign',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = ReassignReportSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid reassignment payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const report = await reportService.reassignReport(request.user!, id, parsed.data);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 409 || error.code === 'OPTIMISTIC_LOCK_CONFLICT') {
          return reply.code(409).send({
            error: { code: 'OPTIMISTIC_LOCK_CONFLICT', message: error.message },
          });
        }
        if (error.statusCode === 403 || error.code === 'FORBIDDEN') {
          return reply.code(403).send({
            error: { code: 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );

  // 8. Start Progress
  fastify.post(
    '/reports/:id/start-progress',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = StartProgressSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid start-progress payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const report = await reportService.startProgress(request.user!, id, parsed.data);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 409 || error.code === 'OPTIMISTIC_LOCK_CONFLICT') {
          return reply.code(409).send({
            error: { code: 'OPTIMISTIC_LOCK_CONFLICT', message: error.message },
          });
        }
        if (error.statusCode === 400 || error.code === 'INVALID_STATE_TRANSITION') {
          return reply.code(400).send({
            error: { code: error.code || 'INVALID_STATE_TRANSITION', message: error.message },
          });
        }
        if (error.statusCode === 403 || error.code === 'FORBIDDEN') {
          return reply.code(403).send({
            error: { code: 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );

  // 9. Resolve Report
  fastify.post(
    '/reports/:id/resolve',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = ResolveReportSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid resolve payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const report = await reportService.resolveReport(request.user!, id, parsed.data);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 409 || error.code === 'OPTIMISTIC_LOCK_CONFLICT') {
          return reply.code(409).send({
            error: { code: 'OPTIMISTIC_LOCK_CONFLICT', message: error.message },
          });
        }
        if (error.statusCode === 400 || error.code === 'INVALID_STATE_TRANSITION') {
          return reply.code(400).send({
            error: { code: error.code || 'INVALID_STATE_TRANSITION', message: error.message },
          });
        }
        if (error.statusCode === 403 || error.code === 'FORBIDDEN') {
          return reply.code(403).send({
            error: { code: 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );

  // 10. Confirm Resolution (Reporter Student only)
  fastify.post(
    '/reports/:id/confirm-resolution',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = ConfirmResolutionSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid confirm-resolution payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const report = await reportService.confirmResolution(request.user!, id, parsed.data);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 409 || error.code === 'OPTIMISTIC_LOCK_CONFLICT') {
          return reply.code(409).send({
            error: { code: 'OPTIMISTIC_LOCK_CONFLICT', message: error.message },
          });
        }
        if (error.statusCode === 400 || error.code === 'INVALID_STATE_TRANSITION') {
          return reply.code(400).send({
            error: { code: error.code || 'INVALID_STATE_TRANSITION', message: error.message },
          });
        }
        if (error.statusCode === 403 || error.code === 'CONFIRMATION_FORBIDDEN') {
          return reply.code(403).send({
            error: { code: 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );

  // 11. Reject Resolution (Reporter Student only)
  fastify.post(
    '/reports/:id/reject-resolution',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = RejectResolutionSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid reject-resolution payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const report = await reportService.rejectResolution(request.user!, id, parsed.data);
        return reply.code(200).send({ data: report });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 409 || error.code === 'OPTIMISTIC_LOCK_CONFLICT') {
          return reply.code(409).send({
            error: { code: 'OPTIMISTIC_LOCK_CONFLICT', message: error.message },
          });
        }
        if (error.statusCode === 400 || error.code === 'INVALID_STATE_TRANSITION') {
          return reply.code(400).send({
            error: { code: error.code || 'INVALID_STATE_TRANSITION', message: error.message },
          });
        }
        if (error.statusCode === 403 || error.code === 'REJECTION_FORBIDDEN') {
          return reply.code(403).send({
            error: { code: 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );

  // 12. Add Progress Note
  fastify.post(
    '/reports/:id/progress-notes',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = CreateProgressNoteSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid progress note payload',
            details: parsed.error.format(),
          },
        });
      }

      try {
        const note = await reportService.addProgressNote(request.user!, id, parsed.data);
        return reply.code(201).send({ data: note });
      } catch (err: unknown) {
        const error = err as RouteError;
        if (error.statusCode === 403 || error.code === 'FORBIDDEN_NOTE_SCOPE') {
          return reply.code(403).send({
            error: { code: error.code || 'FORBIDDEN', message: error.message },
          });
        }
        if (error.statusCode === 404) {
          return reply.code(404).send({
            error: { code: 'REPORT_NOT_FOUND', message: 'Report not found' },
          });
        }
        throw err;
      }
    },
  );
};
