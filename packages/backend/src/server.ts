import fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyCookie from '@fastify/cookie';
import { EnvConfig } from './config/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { getIdentityProvider } from './auth/identity-provider.js';
import { AuthService } from './auth/auth-service.js';
import { UserService } from './services/user-service.js';
import { createAuthMiddleware } from './auth/middleware.js';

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

  // Cookie support
  await app.register(fastifyCookie);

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

  // Database, Auth Service, and User Service Dependency Wiring
  const idp = getIdentityProvider(config);
  const authService = new AuthService(null, idp, config);
  const userService = new UserService(null);
  const authMiddleware = createAuthMiddleware(authService);

  // Decorate fastify with auth and user utilities
  app.decorate('authService', authService);
  app.decorate('userService', userService);
  app.decorate('authMiddleware', authMiddleware);

  // Register Routes
  await app.register(healthRoutes);
  await app.register(authRoutes, {
    prefix: '/api/v1/auth',
    authService,
    authMiddleware,
    config,
  });
  await app.register(userRoutes, {
    prefix: '/api/v1',
    userService,
    authMiddleware,
  });

  return app;
}
