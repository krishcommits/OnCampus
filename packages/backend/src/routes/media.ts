import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { RequestMediaUploadUrlSchema } from '@oncampus/shared';
import { MediaService } from '../services/media-service.js';
import { AuthMiddleware } from '../auth/middleware.js';

export interface MediaRoutesOptions {
  mediaService: MediaService;
  authMiddleware: AuthMiddleware;
}

const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const mediaRoutes: FastifyPluginAsync<MediaRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: MediaRoutesOptions,
): Promise<void> => {
  const { mediaService, authMiddleware } = opts;

  // 1. Request presigned upload URL
  fastify.post(
    '/media/upload-url',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const parseResult = RequestMediaUploadUrlSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid media upload request',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const uploadData = await mediaService.requestUploadUrl(request.user!.id, parseResult.data);
        return reply.code(200).send({ data: uploadData });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'MEDIA_POLICY_ERROR',
            message: error instanceof Error ? error.message : 'Failed to generate upload URL',
            requestId: request.id,
          },
        });
      }
    },
  );

  // 2. Request authorized download URL
  fastify.get(
    '/media/:id/download-url',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid media ID',
            requestId: request.id,
          },
        });
      }

      try {
        const downloadData = await mediaService.getDownloadUrl(request.user!, paramResult.data.id);
        return reply.code(200).send({ data: downloadData });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Media download access denied';
        const isNotFound = message.includes('not found');
        return reply.code(isNotFound ? 404 : 403).send({
          error: {
            code: isNotFound ? 'MEDIA_NOT_FOUND' : 'FORBIDDEN',
            message,
            requestId: request.id,
          },
        });
      }
    },
  );

  // 3. Get media metadata
  fastify.get(
    '/media/:id',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid media ID',
            requestId: request.id,
          },
        });
      }

      try {
        const media = await mediaService.getMediaById(paramResult.data.id);
        if (media.uploaderId !== request.user!.id && request.user!.role !== 'ADMIN') {
          return reply.code(403).send({
            error: {
              code: 'FORBIDDEN',
              message: 'You do not have permission to view this media resource',
              requestId: request.id,
            },
          });
        }
        return reply.code(200).send({ data: media });
      } catch (error) {
        return reply.code(404).send({
          error: {
            code: 'MEDIA_NOT_FOUND',
            message: error instanceof Error ? error.message : 'Media not found',
            requestId: request.id,
          },
        });
      }
    },
  );

  // 4. Upload media directly (supports base64 image data)
  fastify.post(
    '/media/upload',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const UploadSchema = z.object({
        fileName: z.string().min(1).max(255),
        mimeType: z.enum(['image/jpeg', 'image/png']),
        fileSizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
        data: z.string().min(1),
      });

      const parseResult = UploadSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid media upload payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }

      try {
        const result = await mediaService.uploadMediaDirect(request.user!.id, parseResult.data);
        return reply.code(201).send({ data: result });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'MEDIA_UPLOAD_ERROR',
            message: error instanceof Error ? error.message : 'Failed to upload media',
            requestId: request.id,
          },
        });
      }
    },
  );

  // 5. Get authorized media content (streams/serves image file)
  fastify.get(
    '/media/:id/content',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid media ID',
            requestId: request.id,
          },
        });
      }

      try {
        const { data, contentType } = await mediaService.getMediaContent(
          request.user!,
          paramResult.data.id,
        );
        return reply.type(contentType).send(data);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Media access denied';
        const isNotFound = message.includes('not found');
        return reply.code(isNotFound ? 404 : 403).send({
          error: {
            code: isNotFound ? 'MEDIA_NOT_FOUND' : 'FORBIDDEN',
            message,
            requestId: request.id,
          },
        });
      }
    },
  );
};
