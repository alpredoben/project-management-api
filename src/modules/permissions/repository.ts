import { IsNull, Not, Repository } from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { Permission } from "../../database/entities/permission.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import { PermissionListQuery } from "./dto";

export class PermissionRepository {
  private readonly permissions: Repository<Permission>;

  constructor() {
    this.permissions = OpenDataSource.getRepository(Permission);
  }

  existNameById(id: string, name: string) {
    const exists = this.permissions.findOne({
      where: [{ name, id: Not(id), deleted_at: IsNull() }],
    });

    return exists;
  }

  async fetchPagination(
    query: PermissionListQuery,
  ): Promise<{ data: Permission[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.permissions
      .createQueryBuilder("permission")
      .select([
        "permission.id",
        "permission.name",
        "permission.module",
        "permission.description",
        "permission.created_at",
        "permission.updated_at",
      ]).where("permission.deleted_at IS NULL");

    if (query.search) {
      queryBuilder.andWhere(
        `(
          LOWER(permission.name) LIKE LOWER(:search)
          OR LOWER(permission.module) LIKE LOWER(:search)
          OR LOWER(COALESCE(permission.description, '')) LIKE LOWER(:search)
        )`,
        { search: `%${query.search}%` },
      );
    }

    const [data, totalItems] = await queryBuilder
      .orderBy(`permission.${query.sortBy}`, query.orderBy)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  async fetchListGroup(): Promise<Record<string, any>[]> {
    return this.permissions
      .createQueryBuilder("permission")
      .select("INITCAP(permission.module)", "module_name")
      .addSelect(
        `JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', permission.id,
              'name', permission.name,
              'description', permission.description,
              'created_at', permission.created_at,
              'updated_at', permission.updated_at
            )
          )`,
        "permission_items",
      )
      .where("permission.deleted_at IS NULL")
      .groupBy("INITCAP(permission.module)")
      .orderBy("INITCAP(permission.module)", "ASC")
      .getRawMany();
  }

  findById(id: string): Promise<Permission | null> {
    return this.permissions.findOne({ where: { id, deleted_at: IsNull() } });
  }

  findByName(name: string): Promise<Permission | null> {
    return this.permissions.findOne({ where: { name, deleted_at: IsNull() } });
  }

  create(data: Partial<Permission>): Permission {
    return this.permissions.create(data);
  }

  save(permission: Permission): Promise<Permission> {
    return this.permissions.save(permission);
  }

  async softDelete(permission: Permission): Promise<void> {
    await this.permissions.save(permission);
  }
}
