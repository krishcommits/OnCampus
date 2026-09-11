import { z } from 'zod';
import {
  CampusSchema,
  CreateCampusSchema,
  UpdateCampusSchema,
  BuildingSchema,
  CreateBuildingSchema,
  UpdateBuildingSchema,
  FloorSchema,
  CreateFloorSchema,
  UpdateFloorSchema,
  RoomAreaSchema,
  CreateRoomAreaSchema,
  UpdateRoomAreaSchema,
} from '../schemas/location.js';

export type Campus = z.infer<typeof CampusSchema>;
export type CreateCampusRequest = z.infer<typeof CreateCampusSchema>;
export type UpdateCampusRequest = z.infer<typeof UpdateCampusSchema>;

export type Building = z.infer<typeof BuildingSchema>;
export type CreateBuildingRequest = z.infer<typeof CreateBuildingSchema>;
export type UpdateBuildingRequest = z.infer<typeof UpdateBuildingSchema>;

export type Floor = z.infer<typeof FloorSchema>;
export type CreateFloorRequest = z.infer<typeof CreateFloorSchema>;
export type UpdateFloorRequest = z.infer<typeof UpdateFloorSchema>;

export type RoomArea = z.infer<typeof RoomAreaSchema>;
export type CreateRoomAreaRequest = z.infer<typeof CreateRoomAreaSchema>;
export type UpdateRoomAreaRequest = z.infer<typeof UpdateRoomAreaSchema>;
