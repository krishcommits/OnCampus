import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  UpdateStudentProfileSchema,
  UpdateStaffProfileSchema,
  AdminUpdateUserRoleSchema,
} from '@oncampus/shared';
import { UserService } from '../services/user-service.js';
import { AuthMiddleware } from '../auth/middleware.js';

export interface UserRoutesOptions {
  userService: UserService;
  authMiddleware: AuthMiddleware;
}

const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const userRoutes: FastifyPluginAsync<UserRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: UserRoutesOptions,
): Promise<void> => {
  const { userService, authMiddleware } = opts;

  // 1. GET /api/v1/student/profile
  fastify.get(
    '/student/profile',
    {
      preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STUDENT')],
    },
    async (request, reply) => {
      try {
        const profile = await userService.getStudentProfile(request.user!.id);
        return reply.code(200).send({ data: profile });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to retrieve profile';
        return reply.code(404).send({
          error: {
            code: 'PROFILE_NOT_FOUND',
            message,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 2. PATCH /api/v1/student/profile
  fastify.patch(
    '/student/profile',
    {
      preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STUDENT')],
    },
    async (request, reply) => {
      const parseResult = UpdateStudentProfileSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message:
              'Invalid profile update parameters. Only contact and academic department fields are permitted.',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const updated = await userService.updateStudentProfile(request.user!.id, parseResult.data);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to update student profile';
        return reply.code(400).send({
          error: {
            code: 'UPDATE_FAILED',
            message,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 3. GET /api/v1/staff/profile
  fastify.get(
    '/staff/profile',
    {
      preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF', 'ADMIN')],
    },
    async (request, reply) => {
      try {
        const profile = await userService.getStaffProfile(request.user!.id);
        return reply.code(200).send({ data: profile });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to retrieve staff profile';
        return reply.code(404).send({
          error: {
            code: 'PROFILE_NOT_FOUND',
            message,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 4. PATCH /api/v1/staff/profile
  fastify.patch(
    '/staff/profile',
    {
      preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('STAFF')],
    },
    async (request, reply) => {
      const parseResult = UpdateStaffProfileSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message:
              'Invalid staff update parameters. Only office location and title fields are permitted.',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const updated = await userService.updateStaffProfile(request.user!.id, parseResult.data);
        return reply.code(200).send({ data: updated });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to update staff profile';
        return reply.code(400).send({
          error: {
            code: 'UPDATE_FAILED',
            message,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 5. PATCH /api/v1/admin/users/:id/role
  fastify.patch(
    '/admin/users/:id/role',
    {
      preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')],
    },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid user ID format (must be a valid UUID)',
            details: paramResult.error.format(),
            requestId: request.id,
          },
        });
      }

      const parseResult = AdminUpdateUserRoleSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid role update payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const updated = await userService.adminUpdateUserRoleAndScopes(
          request.user!.id,
          paramResult.data.id,
          parseResult.data,
        );
        return reply.code(200).send({ data: updated });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to update user role';
        const code =
          error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
            ? error.code
            : 'ROLE_UPDATE_FAILED';
        return reply.code(400).send({
          error: {
            code,
            message,
            requestId: request.id,
          },
        });
      }
    },
  );
};
