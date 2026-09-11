import { Kysely, sql } from 'kysely';
import {
  Campus,
  CreateCampusRequest,
  UpdateCampusRequest,
  Building,
  CreateBuildingRequest,
  UpdateBuildingRequest,
  Floor,
  CreateFloorRequest,
  UpdateFloorRequest,
  RoomArea,
  CreateRoomAreaRequest,
  UpdateRoomAreaRequest,
} from '@oncampus/shared';
import { Database } from '../db/types.js';
import { generateUuidV7, getDb } from '../db/client.js';

export class LocationService {
  constructor(private customDb?: Kysely<Database> | null) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  // --- Campuses ---

  async listCampuses(includeInactive = false): Promise<Campus[]> {
    let query = this.db.selectFrom('campuses').selectAll();
    if (!includeInactive) {
      query = query.where('is_active', '=', true).where('deleted_at', 'is', null);
    }
    const rows = await query.orderBy('name', 'asc').execute();
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      code: r.code ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    }));
  }

  async getCampusById(id: string): Promise<Campus> {
    const r = await this.db
      .selectFrom('campuses')
      .where('id', '=', id)
      .selectAll()
      .executeTakeFirst();

    if (!r) {
      throw new Error('Campus not found');
    }

    return {
      id: r.id,
      name: r.name,
      code: r.code ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    };
  }

  async createCampus(input: CreateCampusRequest): Promise<Campus> {
    const id = generateUuidV7();
    await this.db
      .insertInto('campuses')
      .values({
        id,
        name: input.name,
        code: input.code ?? null,
        is_active: true,
      })
      .execute();

    return this.getCampusById(id);
  }

  async updateCampus(id: string, input: UpdateCampusRequest): Promise<Campus> {
    await this.getCampusById(id);

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.name !== undefined) updateValues.name = input.name;
    if (input.code !== undefined) updateValues.code = input.code;
    if (input.isActive !== undefined) {
      updateValues.is_active = input.isActive;
      updateValues.deleted_at = input.isActive ? null : sql`CURRENT_TIMESTAMP`;
    }

    await this.db.updateTable('campuses').set(updateValues).where('id', '=', id).execute();

    return this.getCampusById(id);
  }

  async deleteCampus(id: string): Promise<Campus> {
    await this.getCampusById(id);

    // Soft deactivation
    await this.db
      .updateTable('campuses')
      .set({
        is_active: false,
        deleted_at: sql`CURRENT_TIMESTAMP`,
        updated_at: sql`CURRENT_TIMESTAMP`,
      })
      .where('id', '=', id)
      .execute();

    return this.getCampusById(id);
  }

  // --- Buildings ---

  async listBuildings(campusId: string, includeInactive = false): Promise<Building[]> {
    let query = this.db.selectFrom('buildings').where('campus_id', '=', campusId).selectAll();

    if (!includeInactive) {
      query = query.where('is_active', '=', true).where('deleted_at', 'is', null);
    }

    const rows = await query.orderBy('name', 'asc').execute();
    return rows.map((r) => ({
      id: r.id,
      campusId: r.campus_id,
      name: r.name,
      code: r.code ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    }));
  }

  async getBuildingById(id: string): Promise<Building> {
    const r = await this.db
      .selectFrom('buildings')
      .where('id', '=', id)
      .selectAll()
      .executeTakeFirst();

    if (!r) {
      throw new Error('Building not found');
    }

    return {
      id: r.id,
      campusId: r.campus_id,
      name: r.name,
      code: r.code ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    };
  }

  async createBuilding(input: CreateBuildingRequest): Promise<Building> {
    // Validate parent campus exists and is active
    const campus = await this.db
      .selectFrom('campuses')
      .where('id', '=', input.campusId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .select(['id'])
      .executeTakeFirst();

    if (!campus) {
      throw new Error('Parent campus does not exist or is inactive');
    }

    const id = generateUuidV7();
    await this.db
      .insertInto('buildings')
      .values({
        id,
        campus_id: input.campusId,
        name: input.name,
        code: input.code ?? null,
        is_active: true,
      })
      .execute();

    return this.getBuildingById(id);
  }

  async updateBuilding(id: string, input: UpdateBuildingRequest): Promise<Building> {
    await this.getBuildingById(id);

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.name !== undefined) updateValues.name = input.name;
    if (input.code !== undefined) updateValues.code = input.code;
    if (input.isActive !== undefined) {
      updateValues.is_active = input.isActive;
      updateValues.deleted_at = input.isActive ? null : sql`CURRENT_TIMESTAMP`;
    }

    await this.db.updateTable('buildings').set(updateValues).where('id', '=', id).execute();

    return this.getBuildingById(id);
  }

  async deleteBuilding(id: string): Promise<Building> {
    await this.getBuildingById(id);

    // Soft deactivation
    await this.db
      .updateTable('buildings')
      .set({
        is_active: false,
        deleted_at: sql`CURRENT_TIMESTAMP`,
        updated_at: sql`CURRENT_TIMESTAMP`,
      })
      .where('id', '=', id)
      .execute();

    return this.getBuildingById(id);
  }

  // --- Floors ---

  async listFloors(buildingId: string, includeInactive = false): Promise<Floor[]> {
    let query = this.db.selectFrom('floors').where('building_id', '=', buildingId).selectAll();

    if (!includeInactive) {
      query = query.where('is_active', '=', true).where('deleted_at', 'is', null);
    }

    const rows = await query.orderBy('floor_number', 'asc').execute();
    return rows.map((r) => ({
      id: r.id,
      buildingId: r.building_id,
      floorNumber: r.floor_number,
      name: r.name,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    }));
  }

  async getFloorById(id: string): Promise<Floor> {
    const r = await this.db
      .selectFrom('floors')
      .where('id', '=', id)
      .selectAll()
      .executeTakeFirst();

    if (!r) {
      throw new Error('Floor not found');
    }

    return {
      id: r.id,
      buildingId: r.building_id,
      floorNumber: r.floor_number,
      name: r.name,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    };
  }

  async createFloor(input: CreateFloorRequest): Promise<Floor> {
    // Validate parent building exists and is active
    const building = await this.db
      .selectFrom('buildings')
      .where('id', '=', input.buildingId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .select(['id'])
      .executeTakeFirst();

    if (!building) {
      throw new Error('Parent building does not exist or is inactive');
    }

    const id = generateUuidV7();
    await this.db
      .insertInto('floors')
      .values({
        id,
        building_id: input.buildingId,
        floor_number: input.floorNumber,
        name: input.name,
        is_active: true,
      })
      .execute();

    return this.getFloorById(id);
  }

  async updateFloor(id: string, input: UpdateFloorRequest): Promise<Floor> {
    await this.getFloorById(id);

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.floorNumber !== undefined) updateValues.floor_number = input.floorNumber;
    if (input.name !== undefined) updateValues.name = input.name;
    if (input.isActive !== undefined) {
      updateValues.is_active = input.isActive;
      updateValues.deleted_at = input.isActive ? null : sql`CURRENT_TIMESTAMP`;
    }

    await this.db.updateTable('floors').set(updateValues).where('id', '=', id).execute();

    return this.getFloorById(id);
  }

  async deleteFloor(id: string): Promise<Floor> {
    await this.getFloorById(id);

    // Soft deactivation
    await this.db
      .updateTable('floors')
      .set({
        is_active: false,
        deleted_at: sql`CURRENT_TIMESTAMP`,
        updated_at: sql`CURRENT_TIMESTAMP`,
      })
      .where('id', '=', id)
      .execute();

    return this.getFloorById(id);
  }

  // --- Rooms / Areas ---

  async listRooms(floorId: string, includeInactive = false): Promise<RoomArea[]> {
    let query = this.db.selectFrom('rooms_areas').where('floor_id', '=', floorId).selectAll();

    if (!includeInactive) {
      query = query.where('is_active', '=', true).where('deleted_at', 'is', null);
    }

    const rows = await query.orderBy('name', 'asc').execute();
    return rows.map((r) => ({
      id: r.id,
      floorId: r.floor_id,
      name: r.name,
      roomNumber: r.room_number ?? null,
      areaType: r.area_type ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    }));
  }

  async getRoomById(id: string): Promise<RoomArea> {
    const r = await this.db
      .selectFrom('rooms_areas')
      .where('id', '=', id)
      .selectAll()
      .executeTakeFirst();

    if (!r) {
      throw new Error('Room/Area not found');
    }

    return {
      id: r.id,
      floorId: r.floor_id,
      name: r.name,
      roomNumber: r.room_number ?? null,
      areaType: r.area_type ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    };
  }

  async createRoomArea(input: CreateRoomAreaRequest): Promise<RoomArea> {
    // Validate parent floor exists and is active
    const floor = await this.db
      .selectFrom('floors')
      .where('id', '=', input.floorId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .select(['id'])
      .executeTakeFirst();

    if (!floor) {
      throw new Error('Parent floor does not exist or is inactive');
    }

    const id = generateUuidV7();
    await this.db
      .insertInto('rooms_areas')
      .values({
        id,
        floor_id: input.floorId,
        name: input.name,
        room_number: input.roomNumber ?? null,
        area_type: input.areaType ?? null,
        is_active: true,
      })
      .execute();

    return this.getRoomById(id);
  }

  async updateRoomArea(id: string, input: UpdateRoomAreaRequest): Promise<RoomArea> {
    await this.getRoomById(id);

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.name !== undefined) updateValues.name = input.name;
    if (input.roomNumber !== undefined) updateValues.room_number = input.roomNumber;
    if (input.areaType !== undefined) updateValues.area_type = input.areaType;
    if (input.isActive !== undefined) {
      updateValues.is_active = input.isActive;
      updateValues.deleted_at = input.isActive ? null : sql`CURRENT_TIMESTAMP`;
    }

    await this.db.updateTable('rooms_areas').set(updateValues).where('id', '=', id).execute();

    return this.getRoomById(id);
  }

  async deleteRoomArea(id: string): Promise<RoomArea> {
    await this.getRoomById(id);

    // Soft deactivation
    await this.db
      .updateTable('rooms_areas')
      .set({
        is_active: false,
        deleted_at: sql`CURRENT_TIMESTAMP`,
        updated_at: sql`CURRENT_TIMESTAMP`,
      })
      .where('id', '=', id)
      .execute();

    return this.getRoomById(id);
  }
}
