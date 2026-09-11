import { z } from 'zod';

export const CampusSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255),
  code: z.string().max(50).nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional(),
});

export const CreateCampusSchema = z
  .object({
    name: z.string().trim().min(1, 'Campus name is required').max(255),
    code: z.string().trim().max(50).nullable().optional(),
  })
  .strict();

export const UpdateCampusSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    code: z.string().trim().max(50).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const BuildingSchema = z.object({
  id: z.string().uuid(),
  campusId: z.string().uuid(),
  name: z.string().min(1).max(255),
  code: z.string().max(50).nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional(),
});

export const CreateBuildingSchema = z
  .object({
    campusId: z.string().uuid('Valid campus ID is required'),
    name: z.string().trim().min(1, 'Building name is required').max(255),
    code: z.string().trim().max(50).nullable().optional(),
  })
  .strict();

export const UpdateBuildingSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    code: z.string().trim().max(50).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const FloorSchema = z.object({
  id: z.string().uuid(),
  buildingId: z.string().uuid(),
  floorNumber: z.number().int(),
  name: z.string().min(1).max(100),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional(),
});

export const CreateFloorSchema = z
  .object({
    buildingId: z.string().uuid('Valid building ID is required'),
    floorNumber: z.number().int(),
    name: z.string().trim().min(1, 'Floor name is required').max(100),
  })
  .strict();

export const UpdateFloorSchema = z
  .object({
    floorNumber: z.number().int().optional(),
    name: z.string().trim().min(1).max(100).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const RoomAreaSchema = z.object({
  id: z.string().uuid(),
  floorId: z.string().uuid(),
  name: z.string().min(1).max(255),
  roomNumber: z.string().max(50).nullable().optional(),
  areaType: z.string().max(50).nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional(),
});

export const CreateRoomAreaSchema = z
  .object({
    floorId: z.string().uuid('Valid floor ID is required'),
    name: z.string().trim().min(1, 'Room/Area name is required').max(255),
    roomNumber: z.string().trim().max(50).nullable().optional(),
    areaType: z.string().trim().max(50).nullable().optional(),
  })
  .strict();

export const UpdateRoomAreaSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    roomNumber: z.string().trim().max(50).nullable().optional(),
    areaType: z.string().trim().max(50).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();
