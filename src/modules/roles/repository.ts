import { IsNull, Not, Repository } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import { Permission } from '../../database/entities/permission.entity';
import { Role } from '../../database/entities/role.entity';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { toPaginationResult } from '../../shared/utils/pagination.util';
import { RoleListQuery } from './dto';

export class RoleRepository {
    private readonly roles: Repository<Role>;
    private readonly permissions: Repository<Permission>;

    constructor() {
        this.roles = OpenDataSource.getRepository(Role);
        this.permissions = OpenDataSource.getRepository(Permission);
    }

    async fetchPagination(
        query: RoleListQuery,
    ): Promise<{ data: Role[]; meta: In_API_AttributMeta }> {
        const queryBuilder = this.roles
            .createQueryBuilder('role')
            .select([
                'role.id',
                'role.name',
                'role.slug',
                'role.scope',
                'role.description',
                'role.created_at',
                'role.updated_at',
            ])
            .where(`role.deleted_at IS NULL`);

        if (query.search) {
            queryBuilder.andWhere(
                `(
          LOWER(role.name) LIKE LOWER(:search)
          OR LOWER(role.slug) LIKE LOWER(:search)
          OR LOWER(COALESCE(role.description, '')) LIKE LOWER(:search)
        )`,
                { search: `%${query.search}%` },
            );
        }

        if (query.scope) {
            queryBuilder.andWhere('role.scope = :scope', { scope: query.scope });
        }

        const exceptionRoles = query.exception_role_name;

        if (Array.isArray(exceptionRoles) && exceptionRoles.length > 0) {
            queryBuilder.andWhere('role.name NOT IN (:...arrayData)', {
                arrayData: exceptionRoles,
            });
        }

        const [data, totalItems] = await queryBuilder
            .orderBy(`role.${query.sortBy}`, query.orderBy)
            .skip((query.page - 1) * query.limit)
            .take(query.limit)
            .getManyAndCount();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    existSlugById(id: string, slug: string) {
        const exists = this.roles.findOne({
            where: [{ slug, id: Not(id), deleted_at: IsNull() }],
        });

        return exists;
    }

    findById(id: string): Promise<Role | null> {
        return this.roles.findOne({
            where: { id, deleted_at: IsNull() },
            select: {
                id: true,
                name: true,
                slug: true,
                scope: true,
                description: true,
                created_at: true,
                updated_at: true,
                permissions: {
                    id: true,
                    name: true,
                    module: true,
                    description: true,
                },
            },
            relations: ['permissions'],
        });
    }

    findByName(name: string): Promise<Role | null> {
        return this.roles.findOne({ where: { name, deleted_at: IsNull() }, select: ['id'] });
    }

    findBySlug(slug: string): Promise<Role | null> {
        return this.roles.findOne({ where: { slug, deleted_at: IsNull() }, select: ['id'] });
    }

    findPermissionsByIds(ids: string[]): Promise<Permission[]> {
        if (ids.length === 0) return Promise.resolve([]);
        return this.permissions
            .createQueryBuilder('permission')
            .where('permission.id IN (:...ids)', { ids })
            .where('permission.deleted_at IS NULL')
            .getMany();
    }

    create(data: Partial<Role>): Role {
        return this.roles.create(data);
    }

    save(role: Role): Promise<Role> {
        return this.roles.save(role);
    }

    async softDelete(role: Role): Promise<void> {
        await this.roles.save(role);
    }
}
