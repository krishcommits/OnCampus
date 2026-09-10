import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { HealthResponse, ReadinessResponse } from '@oncampus/shared';
import { checkDatabaseHealth } from '../db/index.js';

const startTime = Date.now();

export const healthRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.get('/health', async (_request, reply) => {
    const response: HealthResponse = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor((Date.now() - startTime) / 1000),
      environment: process.env.NODE_ENV || 'development',
    };
    return reply.status(200).send(response);
  });

  fastify.get('/ready', async (_request, reply) => {
    const dbCheck = await checkDatabaseHealth();

    const isReady = dbCheck.isHealthy;
    const response: ReadinessResponse = {
      status: isReady ? 'ready' : 'not_ready',
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: dbCheck.status,
          message: dbCheck.message,
        },
      },
    };

    const statusCode = isReady ? 200 : 503;
    return reply.status(statusCode).send(response);
  });
};
