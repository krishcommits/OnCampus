import fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import fastifyCookie from '@fastify/cookie';
import { EnvConfig } from './config/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { locationRoutes } from './routes/locations.js';
import { taxonomyRoutes } from './routes/taxonomy.js';
import { mediaRoutes } from './routes/media.js';
import { reportRoutes } from './routes/reports.js';
import { staffReportRoutes } from './routes/staff-reports.js';
import { adminRoutes } from './routes/admin.js';
import { noticeRoutes } from './routes/notices.js';
import { studentNotificationRoutes } from './routes/student-notifications.js';
import { lostFoundRoutes } from './routes/lost-found.js';
import { getIdentityProvider } from './auth/identity-provider.js';
import { AuthService } from './auth/auth-service.js';
import { UserService } from './services/user-service.js';
import { LocationService } from './services/location-service.js';
import { TaxonomyService } from './services/taxonomy-service.js';
import { MediaService } from './services/media-service.js';
import { ReportService } from './services/report-service.js';
import { IdempotencyService } from './services/idempotency-service.js';
import { AutoCloseService } from './services/auto-close-service.js';
import { getStorageProvider } from './storage/index.js';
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

  // Database, Storage, Auth, Location, Taxonomy, Media, and Report Dependency Wiring
  const idp = getIdentityProvider(config);
  const storageProvider = getStorageProvider(config);
  const authService = new AuthService(null, idp, config);
  const userService = new UserService(null, storageProvider);
  const locationService = new LocationService(null);
  const taxonomyService = new TaxonomyService(null);
  const mediaService = new MediaService(storageProvider, null);
  const idempotencyService = new IdempotencyService(null);
  const reportService = new ReportService(taxonomyService, storageProvider, null);
  const autoCloseService = new AutoCloseService(null);
  const authMiddleware = createAuthMiddleware(authService);

  // Decorate fastify with utilities
  app.decorate('authService', authService);
  app.decorate('userService', userService);
  app.decorate('locationService', locationService);
  app.decorate('taxonomyService', taxonomyService);
  app.decorate('mediaService', mediaService);
  app.decorate('reportService', reportService);
  app.decorate('idempotencyService', idempotencyService);
  app.decorate('autoCloseService', autoCloseService);
  app.decorate('storageProvider', storageProvider);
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
  await app.register(locationRoutes, {
    prefix: '/api/v1',
    locationService,
    authMiddleware,
  });
  await app.register(taxonomyRoutes, {
    prefix: '/api/v1',
    taxonomyService,
    authMiddleware,
  });
  await app.register(mediaRoutes, {
    prefix: '/api/v1',
    mediaService,
    authMiddleware,
  });
  await app.register(reportRoutes, {
    prefix: '/api/v1',
    reportService,
    idempotencyService,
    authMiddleware,
  });
  await app.register(staffReportRoutes, {
    prefix: '/api/v1',
    reportService,
    authMiddleware,
  });
  await app.register(adminRoutes, {
    prefix: '/api/v1',
    reportService,
    userService,
    authMiddleware,
    idp,
  });
  await app.register(noticeRoutes, {
    prefix: '/api/v1',
    authMiddleware,
  });
  await app.register(studentNotificationRoutes, {
    prefix: '/api/v1',
    authMiddleware,
  });
  await app.register(lostFoundRoutes, {
    prefix: '/api/v1',
    authMiddleware,
  });

  return app;
}
