import { z } from 'zod';
import { CampusSchema, BuildingSchema, FloorSchema, RoomAreaSchema } from './location.js';

export const IssueCategorySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().nullable().optional(),
  icon: z.string().max(100).nullable().optional(),
  defaultDepartmentId: z.string().uuid().nullable().optional(),
  displayOrder: z.number().int(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional(),
});

export const CreateIssueCategorySchema = z
  .object({
    name: z.string().trim().min(1, 'Category name is required').max(255),
    description: z.string().trim().nullable().optional(),
    icon: z.string().trim().max(100).nullable().optional(),
    defaultDepartmentId: z.string().uuid('Valid department ID is required').nullable().optional(),
    displayOrder: z.number().int().default(0),
  })
  .strict();

export const UpdateIssueCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().nullable().optional(),
    icon: z.string().trim().max(100).nullable().optional(),
    defaultDepartmentId: z.string().uuid().nullable().optional(),
    displayOrder: z.number().int().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const IssuePrioritySchema = z.object({
  id: z.string().uuid(),
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(100),
  rankOrder: z.number().int(),
  description: z.string().nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const CreateIssuePrioritySchema = z
  .object({
    code: z.string().trim().min(1, 'Priority code is required').max(50),
    name: z.string().trim().min(1, 'Priority name is required').max(100),
    rankOrder: z.number().int(),
    description: z.string().trim().nullable().optional(),
  })
  .strict();

export const UpdateIssuePrioritySchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    rankOrder: z.number().int().optional(),
    description: z.string().trim().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .strict();

export const ValidateReportClassificationSchema = z
  .object({
    campusId: z.string().uuid('Valid campus ID is required'),
    buildingId: z.string().uuid('Valid building ID is required'),
    floorId: z.string().uuid('Valid floor ID is required'),
    roomAreaId: z.string().uuid('Valid room/area ID is required'),
    categoryId: z.string().uuid('Valid category ID is required'),
    priorityId: z.string().uuid('Valid priority ID is required'),
  })
  .strict();

export const ValidatedReportClassificationResponseSchema = z.object({
  data: z.object({
    isValid: z.boolean(),
    category: IssueCategorySchema,
    priority: IssuePrioritySchema,
    location: z.object({
      campus: CampusSchema,
      building: BuildingSchema,
      floor: FloorSchema,
      roomArea: RoomAreaSchema,
    }),
    snapshots: z.object({
      categorySnapshot: z.string(),
      prioritySnapshot: z.string(),
      locationSnapshot: z.string(),
    }),
  }),
});
