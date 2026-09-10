import fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { EnvConfig } from './config/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.js';

export async function buildServer(config: EnvConfig): Promise<FastifyInstance> {
  const isDev = config.NODE_ENV === 'development';

  const app = fastify({
    logger: {
      level: config.LOG_LEVEL,
      transport: isDev
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
            },
          }
        : undefined,
    },
    genReqId: (req) => {
      const headerId = req.headers['x-request-id'];
      if (typeof headerId === 'string' && headerId.trim() !== '') {
        return headerId;
      }
      return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    },
  });

  // Security headers
  await app.register(helmet, {
    contentSecurityPolicy: config.NODE_ENV === 'production',
  });

  // CORS configuration
  await app.register(cors, {
    origin: config.CORS_ORIGIN,
    credentials: true,
  });

  // Centralized Error Handling
  app.setErrorHandler(errorHandler);

  // Set Request-ID in Response Headers
  app.addHook('onSend', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });

  // Register Routes
  await app.register(healthRoutes);

  return app;
}
