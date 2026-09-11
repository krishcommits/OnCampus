import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  CreateIssueCategorySchema,
  UpdateIssueCategorySchema,
  CreateIssuePrioritySchema,
  UpdateIssuePrioritySchema,
  ValidateReportClassificationSchema,
} from '@oncampus/shared';
import { TaxonomyService } from '../services/taxonomy-service.js';
import { AuthMiddleware } from '../auth/middleware.js';

export interface TaxonomyRoutesOptions {
  taxonomyService: TaxonomyService;
  authMiddleware: AuthMiddleware;
}

const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const taxonomyRoutes: FastifyPluginAsync<TaxonomyRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: TaxonomyRoutesOptions,
): Promise<void> => {
  const { taxonomyService, authMiddleware } = opts;

  // --- Active Taxonomy Read Routes (Authenticated) ---

  fastify.get(
    '/categories',
    { preHandler: [authMiddleware.authenticate] },
    async (_request, reply) => {
      const categories = await taxonomyService.listActiveCategories();
      return reply.code(200).send({ data: categories });
    },
  );

  fastify.get(
    '/priorities',
    { preHandler: [authMiddleware.authenticate] },
    async (_request, reply) => {
      const priorities = await taxonomyService.listActivePriorities();
      return reply.code(200).send({ data: priorities });
    },
  );

  // --- Report Classification Validation Route ---

  fastify.post(
    '/taxonomy/validate-classification',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const parseResult = ValidateReportClassificationSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid classification parameters',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const validated = await taxonomyService.validateReportClassification(parseResult.data);
        return reply.code(200).send({ data: validated });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'CLASSIFICATION_INVALID',
            message:
              error instanceof Error ? error.message : 'Invalid report classification hierarchy',
            requestId: request.id,
          },
        });
      }
    },
  );

  // --- Administrative Category Management (Admin Only) ---

  fastify.get(
    '/admin/config/categories',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (_request, reply) => {
      const categories = await taxonomyService.listAllCategories();
      return reply.code(200).send({ data: categories });
    },
  );

  fastify.post(
    '/admin/config/categories',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const parseResult = CreateIssueCategorySchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid category creation payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const category = await taxonomyService.createCategory(parseResult.data);
        return reply.code(201).send({ data: category });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'TAXONOMY_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create issue category',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.patch(
    '/admin/config/categories/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid category ID',
            requestId: request.id,
          },
        });
      }

      const parseResult = UpdateIssueCategorySchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid category update payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const category = await taxonomyService.updateCategory(
          paramResult.data.id,
          parseResult.data,
        );
        return reply.code(200).send({ data: category });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'TAXONOMY_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update issue category',
            requestId: request.id,
          },
        });
      }
    },
  );

  // --- Administrative Priority Management (Admin Only) ---

  fastify.get(
    '/admin/config/priorities',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (_request, reply) => {
      const priorities = await taxonomyService.listAllPriorities();
      return reply.code(200).send({ data: priorities });
    },
  );

  fastify.post(
    '/admin/config/priorities',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const parseResult = CreateIssuePrioritySchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid priority creation payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const priority = await taxonomyService.createPriority(parseResult.data);
        return reply.code(201).send({ data: priority });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'TAXONOMY_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create issue priority',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.patch(
    '/admin/config/priorities/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid priority ID',
            requestId: request.id,
          },
        });
      }

      const parseResult = UpdateIssuePrioritySchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid priority update payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const priority = await taxonomyService.updatePriority(
          paramResult.data.id,
          parseResult.data,
        );
        return reply.code(200).send({ data: priority });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'TAXONOMY_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update issue priority',
            requestId: request.id,
          },
        });
      }
    },
  );
};
