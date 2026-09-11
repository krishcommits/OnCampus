import { Kysely, sql } from 'kysely';
import {
  IssueCategory,
  CreateIssueCategoryRequest,
  UpdateIssueCategoryRequest,
  IssuePriority,
  CreateIssuePriorityRequest,
  UpdateIssuePriorityRequest,
  ValidateReportClassificationRequest,
  ValidatedReportClassificationResponse,
} from '@oncampus/shared';
import { Database } from '../db/types.js';
import { generateUuidV7, getDb } from '../db/client.js';

export class TaxonomyService {
  constructor(private customDb?: Kysely<Database> | null) {}

  private get db(): Kysely<Database> {
    return this.customDb || getDb();
  }

  // --- Categories ---

  async listActiveCategories(): Promise<IssueCategory[]> {
    const rows = await this.db
      .selectFrom('issue_categories')
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .orderBy('display_order', 'asc')
      .orderBy('name', 'asc')
      .selectAll()
      .execute();

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? null,
      icon: r.icon ?? null,
      defaultDepartmentId: r.default_department_id ?? null,
      displayOrder: r.display_order,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    }));
  }

  async listAllCategories(): Promise<IssueCategory[]> {
    const rows = await this.db
      .selectFrom('issue_categories')
      .orderBy('display_order', 'asc')
      .orderBy('name', 'asc')
      .selectAll()
      .execute();

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? null,
      icon: r.icon ?? null,
      defaultDepartmentId: r.default_department_id ?? null,
      displayOrder: r.display_order,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    }));
  }

  async getCategoryById(id: string): Promise<IssueCategory> {
    const r = await this.db
      .selectFrom('issue_categories')
      .where('id', '=', id)
      .selectAll()
      .executeTakeFirst();

    if (!r) {
      throw new Error('Issue category not found');
    }

    return {
      id: r.id,
      name: r.name,
      description: r.description ?? null,
      icon: r.icon ?? null,
      defaultDepartmentId: r.default_department_id ?? null,
      displayOrder: r.display_order,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
      deletedAt: r.deleted_at ? r.deleted_at.toISOString() : null,
    };
  }

  async createCategory(input: CreateIssueCategoryRequest): Promise<IssueCategory> {
    // If defaultDepartmentId is provided, verify it exists and is active
    if (input.defaultDepartmentId) {
      const dept = await this.db
        .selectFrom('departments')
        .where('id', '=', input.defaultDepartmentId)
        .where('is_active', '=', true)
        .select(['id'])
        .executeTakeFirst();

      if (!dept) {
        throw new Error('Default department does not exist or is inactive');
      }
    }

    const id = generateUuidV7();
    await this.db
      .insertInto('issue_categories')
      .values({
        id,
        name: input.name,
        description: input.description ?? null,
        icon: input.icon ?? null,
        default_department_id: input.defaultDepartmentId ?? null,
        display_order: input.displayOrder ?? 0,
        is_active: true,
      })
      .execute();

    return this.getCategoryById(id);
  }

  async updateCategory(id: string, input: UpdateIssueCategoryRequest): Promise<IssueCategory> {
    await this.getCategoryById(id);

    if (input.defaultDepartmentId !== undefined && input.defaultDepartmentId !== null) {
      const dept = await this.db
        .selectFrom('departments')
        .where('id', '=', input.defaultDepartmentId)
        .where('is_active', '=', true)
        .select(['id'])
        .executeTakeFirst();

      if (!dept) {
        throw new Error('Default department does not exist or is inactive');
      }
    }

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.name !== undefined) updateValues.name = input.name;
    if (input.description !== undefined) updateValues.description = input.description;
    if (input.icon !== undefined) updateValues.icon = input.icon;
    if (input.defaultDepartmentId !== undefined)
      updateValues.default_department_id = input.defaultDepartmentId;
    if (input.displayOrder !== undefined) updateValues.display_order = input.displayOrder;
    if (input.isActive !== undefined) {
      updateValues.is_active = input.isActive;
      updateValues.deleted_at = input.isActive ? null : sql`CURRENT_TIMESTAMP`;
    }

    await this.db.updateTable('issue_categories').set(updateValues).where('id', '=', id).execute();

    return this.getCategoryById(id);
  }

  async deactivateCategory(id: string): Promise<IssueCategory> {
    await this.getCategoryById(id);

    await this.db
      .updateTable('issue_categories')
      .set({
        is_active: false,
        deleted_at: sql`CURRENT_TIMESTAMP`,
        updated_at: sql`CURRENT_TIMESTAMP`,
      })
      .where('id', '=', id)
      .execute();

    return this.getCategoryById(id);
  }

  // --- Priorities ---

  async listActivePriorities(): Promise<IssuePriority[]> {
    const rows = await this.db
      .selectFrom('issue_priorities')
      .where('is_active', '=', true)
      .orderBy('rank_order', 'asc')
      .selectAll()
      .execute();

    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      rankOrder: r.rank_order,
      description: r.description ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    }));
  }

  async listAllPriorities(): Promise<IssuePriority[]> {
    const rows = await this.db
      .selectFrom('issue_priorities')
      .orderBy('rank_order', 'asc')
      .selectAll()
      .execute();

    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      rankOrder: r.rank_order,
      description: r.description ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    }));
  }

  async getPriorityById(id: string): Promise<IssuePriority> {
    const r = await this.db
      .selectFrom('issue_priorities')
      .where('id', '=', id)
      .selectAll()
      .executeTakeFirst();

    if (!r) {
      throw new Error('Issue priority not found');
    }

    return {
      id: r.id,
      code: r.code,
      name: r.name,
      rankOrder: r.rank_order,
      description: r.description ?? null,
      isActive: r.is_active,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    };
  }

  async createPriority(input: CreateIssuePriorityRequest): Promise<IssuePriority> {
    const id = generateUuidV7();
    await this.db
      .insertInto('issue_priorities')
      .values({
        id,
        code: input.code.toUpperCase(),
        name: input.name,
        rank_order: input.rankOrder,
        description: input.description ?? null,
        is_active: true,
      })
      .execute();

    return this.getPriorityById(id);
  }

  async updatePriority(id: string, input: UpdateIssuePriorityRequest): Promise<IssuePriority> {
    await this.getPriorityById(id);

    const updateValues: Record<string, unknown> = {
      updated_at: sql`CURRENT_TIMESTAMP`,
    };

    if (input.name !== undefined) updateValues.name = input.name;
    if (input.rankOrder !== undefined) updateValues.rank_order = input.rankOrder;
    if (input.description !== undefined) updateValues.description = input.description;
    if (input.isActive !== undefined) updateValues.is_active = input.isActive;

    await this.db.updateTable('issue_priorities').set(updateValues).where('id', '=', id).execute();

    return this.getPriorityById(id);
  }

  async deactivatePriority(id: string): Promise<IssuePriority> {
    await this.getPriorityById(id);

    await this.db
      .updateTable('issue_priorities')
      .set({
        is_active: false,
        updated_at: sql`CURRENT_TIMESTAMP`,
      })
      .where('id', '=', id)
      .execute();

    return this.getPriorityById(id);
  }

  // --- Report Classification Validation ---

  async validateReportClassification(
    input: ValidateReportClassificationRequest,
  ): Promise<ValidatedReportClassificationResponse['data']> {
    // 1. Validate Category
    const category = await this.db
      .selectFrom('issue_categories')
      .where('id', '=', input.categoryId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .selectAll()
      .executeTakeFirst();

    if (!category) {
      throw new Error('Referenced issue category does not exist or is inactive');
    }

    // 2. Validate Priority
    const priority = await this.db
      .selectFrom('issue_priorities')
      .where('id', '=', input.priorityId)
      .where('is_active', '=', true)
      .selectAll()
      .executeTakeFirst();

    if (!priority) {
      throw new Error('Referenced issue priority does not exist or is inactive');
    }

    // 3. Validate Room / Area
    const room = await this.db
      .selectFrom('rooms_areas')
      .where('id', '=', input.roomAreaId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .selectAll()
      .executeTakeFirst();

    if (!room) {
      throw new Error('Referenced room/area does not exist or is inactive');
    }

    // 4. Validate Floor and relationship
    if (room.floor_id !== input.floorId) {
      throw new Error('Room does not belong to the specified floor');
    }

    const floor = await this.db
      .selectFrom('floors')
      .where('id', '=', input.floorId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .selectAll()
      .executeTakeFirst();

    if (!floor) {
      throw new Error('Referenced floor does not exist or is inactive');
    }

    // 5. Validate Building and relationship
    if (floor.building_id !== input.buildingId) {
      throw new Error('Floor does not belong to the specified building');
    }

    const building = await this.db
      .selectFrom('buildings')
      .where('id', '=', input.buildingId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .selectAll()
      .executeTakeFirst();

    if (!building) {
      throw new Error('Referenced building does not exist or is inactive');
    }

    // 6. Validate Campus and relationship
    if (building.campus_id !== input.campusId) {
      throw new Error('Building does not belong to the specified campus');
    }

    const campus = await this.db
      .selectFrom('campuses')
      .where('id', '=', input.campusId)
      .where('is_active', '=', true)
      .where('deleted_at', 'is', null)
      .selectAll()
      .executeTakeFirst();

    if (!campus) {
      throw new Error('Referenced campus does not exist or is inactive');
    }

    // 7. Format authoritative snapshots
    const categorySnapshot = category.name;
    const prioritySnapshot = priority.code;
    const roomSuffix = room.room_number ? ` (${room.room_number})` : '';
    const locationSnapshot = `${campus.name} > ${building.name} > ${floor.name} > ${room.name}${roomSuffix}`;

    return {
      isValid: true,
      category: {
        id: category.id,
        name: category.name,
        description: category.description ?? null,
        icon: category.icon ?? null,
        defaultDepartmentId: category.default_department_id ?? null,
        displayOrder: category.display_order,
        isActive: category.is_active,
        createdAt: category.created_at.toISOString(),
        updatedAt: category.updated_at.toISOString(),
        deletedAt: category.deleted_at ? category.deleted_at.toISOString() : null,
      },
      priority: {
        id: priority.id,
        code: priority.code,
        name: priority.name,
        rankOrder: priority.rank_order,
        description: priority.description ?? null,
        isActive: priority.is_active,
        createdAt: priority.created_at.toISOString(),
        updatedAt: priority.updated_at.toISOString(),
      },
      location: {
        campus: {
          id: campus.id,
          name: campus.name,
          code: campus.code ?? null,
          isActive: campus.is_active,
          createdAt: campus.created_at.toISOString(),
          updatedAt: campus.updated_at.toISOString(),
          deletedAt: campus.deleted_at ? campus.deleted_at.toISOString() : null,
        },
        building: {
          id: building.id,
          campusId: building.campus_id,
          name: building.name,
          code: building.code ?? null,
          isActive: building.is_active,
          createdAt: building.created_at.toISOString(),
          updatedAt: building.updated_at.toISOString(),
          deletedAt: building.deleted_at ? building.deleted_at.toISOString() : null,
        },
        floor: {
          id: floor.id,
          buildingId: floor.building_id,
          floorNumber: floor.floor_number,
          name: floor.name,
          isActive: floor.is_active,
          createdAt: floor.created_at.toISOString(),
          updatedAt: floor.updated_at.toISOString(),
          deletedAt: floor.deleted_at ? floor.deleted_at.toISOString() : null,
        },
        roomArea: {
          id: room.id,
          floorId: room.floor_id,
          name: room.name,
          roomNumber: room.room_number ?? null,
          areaType: room.area_type ?? null,
          isActive: room.is_active,
          createdAt: room.created_at.toISOString(),
          updatedAt: room.updated_at.toISOString(),
          deletedAt: room.deleted_at ? room.deleted_at.toISOString() : null,
        },
      },
      snapshots: {
        categorySnapshot,
        prioritySnapshot,
        locationSnapshot,
      },
    };
  }
}
