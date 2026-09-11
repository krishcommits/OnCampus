import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  CreateCampusSchema,
  UpdateCampusSchema,
  CreateBuildingSchema,
  UpdateBuildingSchema,
  CreateFloorSchema,
  UpdateFloorSchema,
  CreateRoomAreaSchema,
  UpdateRoomAreaSchema,
} from '@oncampus/shared';
import { LocationService } from '../services/location-service.js';
import { AuthMiddleware } from '../auth/middleware.js';

export interface LocationRoutesOptions {
  locationService: LocationService;
  authMiddleware: AuthMiddleware;
}

const UuidParamSchema = z.object({
  id: z.string().uuid(),
});

const CampusIdParamSchema = z.object({
  campusId: z.string().uuid(),
});

const BuildingIdParamSchema = z.object({
  buildingId: z.string().uuid(),
});

const FloorIdParamSchema = z.object({
  floorId: z.string().uuid(),
});

export const locationRoutes: FastifyPluginAsync<LocationRoutesOptions> = async (
  fastify: FastifyInstance,
  opts: LocationRoutesOptions,
): Promise<void> => {
  const { locationService, authMiddleware } = opts;

  // --- Read Hierarchy Routes (Authenticated) ---

  fastify.get(
    '/locations/campuses',
    { preHandler: [authMiddleware.authenticate] },
    async (_request, reply) => {
      const campuses = await locationService.listCampuses();
      return reply.code(200).send({ data: campuses });
    },
  );

  fastify.get(
    '/locations/campuses/:campusId/buildings',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const params = CampusIdParamSchema.safeParse(request.params);
      if (!params.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid campus ID',
            requestId: request.id,
          },
        });
      }
      const buildings = await locationService.listBuildings(params.data.campusId);
      return reply.code(200).send({ data: buildings });
    },
  );

  fastify.get(
    '/locations/buildings/:buildingId/floors',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const params = BuildingIdParamSchema.safeParse(request.params);
      if (!params.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid building ID',
            requestId: request.id,
          },
        });
      }
      const floors = await locationService.listFloors(params.data.buildingId);
      return reply.code(200).send({ data: floors });
    },
  );

  fastify.get(
    '/locations/floors/:floorId/rooms',
    { preHandler: [authMiddleware.authenticate] },
    async (request, reply) => {
      const params = FloorIdParamSchema.safeParse(request.params);
      if (!params.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid floor ID',
            requestId: request.id,
          },
        });
      }
      const rooms = await locationService.listRooms(params.data.floorId);
      return reply.code(200).send({ data: rooms });
    },
  );

  // --- Administrative Location CRUD (Admin Only) ---

  // Campuses
  fastify.post(
    '/admin/locations/campuses',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const parseResult = CreateCampusSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid campus creation payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const campus = await locationService.createCampus(parseResult.data);
        return reply.code(201).send({ data: campus });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create campus',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.patch(
    '/admin/locations/campuses/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid campus ID',
            requestId: request.id,
          },
        });
      }
      const parseResult = UpdateCampusSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid campus update payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const campus = await locationService.updateCampus(paramResult.data.id, parseResult.data);
        return reply.code(200).send({ data: campus });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update campus',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.delete(
    '/admin/locations/campuses/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid campus ID',
            requestId: request.id,
          },
        });
      }
      try {
        const campus = await locationService.deleteCampus(paramResult.data.id);
        return reply.code(200).send({ data: campus });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to delete campus',
            requestId: request.id,
          },
        });
      }
    },
  );

  // Buildings
  fastify.post(
    '/admin/locations/buildings',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const parseResult = CreateBuildingSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid building creation payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const building = await locationService.createBuilding(parseResult.data);
        return reply.code(201).send({ data: building });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create building',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.patch(
    '/admin/locations/buildings/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid building ID',
            requestId: request.id,
          },
        });
      }
      const parseResult = UpdateBuildingSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid building update payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const building = await locationService.updateBuilding(
          paramResult.data.id,
          parseResult.data,
        );
        return reply.code(200).send({ data: building });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update building',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.delete(
    '/admin/locations/buildings/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid building ID',
            requestId: request.id,
          },
        });
      }
      try {
        const building = await locationService.deleteBuilding(paramResult.data.id);
        return reply.code(200).send({ data: building });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to delete building',
            requestId: request.id,
          },
        });
      }
    },
  );

  // Floors
  fastify.post(
    '/admin/locations/floors',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const parseResult = CreateFloorSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid floor creation payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const floor = await locationService.createFloor(parseResult.data);
        return reply.code(201).send({ data: floor });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create floor',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.patch(
    '/admin/locations/floors/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid floor ID',
            requestId: request.id,
          },
        });
      }
      const parseResult = UpdateFloorSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid floor update payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const floor = await locationService.updateFloor(paramResult.data.id, parseResult.data);
        return reply.code(200).send({ data: floor });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update floor',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.delete(
    '/admin/locations/floors/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid floor ID',
            requestId: request.id,
          },
        });
      }
      try {
        const floor = await locationService.deleteFloor(paramResult.data.id);
        return reply.code(200).send({ data: floor });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to delete floor',
            requestId: request.id,
          },
        });
      }
    },
  );

  // Rooms / Areas
  fastify.post(
    '/admin/locations/rooms',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const parseResult = CreateRoomAreaSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid room/area creation payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const room = await locationService.createRoomArea(parseResult.data);
        return reply.code(201).send({ data: room });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create room/area',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.patch(
    '/admin/locations/rooms/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid room/area ID',
            requestId: request.id,
          },
        });
      }
      const parseResult = UpdateRoomAreaSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid room/area update payload',
            details: parseResult.error.format(),
            requestId: request.id,
          },
        });
      }
      try {
        const room = await locationService.updateRoomArea(paramResult.data.id, parseResult.data);
        return reply.code(200).send({ data: room });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update room/area',
            requestId: request.id,
          },
        });
      }
    },
  );

  fastify.delete(
    '/admin/locations/rooms/:id',
    { preHandler: [authMiddleware.authenticate, authMiddleware.requireRole('ADMIN')] },
    async (request, reply) => {
      const paramResult = UuidParamSchema.safeParse(request.params);
      if (!paramResult.success) {
        return reply.code(400).send({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid room/area ID',
            requestId: request.id,
          },
        });
      }
      try {
        const room = await locationService.deleteRoomArea(paramResult.data.id);
        return reply.code(200).send({ data: room });
      } catch (error) {
        return reply.code(400).send({
          error: {
            code: 'LOCATION_ERROR',
            message: error instanceof Error ? error.message : 'Failed to delete room/area',
            requestId: request.id,
          },
        });
      }
    },
  );
};
