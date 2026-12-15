import { IsNull, FindOptionsWhere, Repository, SelectQueryBuilder } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import { WorkspaceMember } from '../../database/entities/workspace_members.entity';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { toPaginationResult } from '../../shared/utils/pagination.util';
import { WorkspaceMemberListQuery } from './dto';

export class WorkspaceMemberRepository {
    private readonly workspaceMembers: Repository<WorkspaceMember>;

    constructor() {
        this.workspaceMembers = OpenDataSource.getRepository(WorkspaceMember);
    }

    async fetchPagination(
        query: WorkspaceMemberListQuery,
    ): Promise<{ data: WorkspaceMember[]; meta: In_API_AttributMeta }> {
        return this.fetchPaginated(this.createPaginationQuery(query), query);
    }

    async fetchByWorkspaceId(
        workspaceId: string,
        query: WorkspaceMemberListQuery,
    ): Promise<{ data: WorkspaceMember[]; meta: In_API_AttributMeta }> {
        const queryBuilder = this.createPaginationQuery(query).andWhere(
            'workspace.id = :workspaceId',
            { workspaceId },
        );

        return this.fetchPaginated(queryBuilder, query);
    }

    async existUser(where: FindOptionsWhere<WorkspaceMember>): Promise<WorkspaceMember | null> {
        if (!where || Object.keys(where).length === 0) {
            return null;
        }

        const cleanWhere = Object.fromEntries(
            Object.entries(where).filter(([, value]) => value !== undefined),
        ) as FindOptionsWhere<WorkspaceMember>;

        if (Object.keys(cleanWhere).length === 0) {
            return null;
        }

        return this.workspaceMembers.findOne({
            where: cleanWhere,
        });
    }

    async existOnUpdateUser(
        id: string,
        input: Partial<WorkspaceMember>,
    ): Promise<WorkspaceMember | null> {
        const findUser = await this.workspaceMembers
            .createQueryBuilder('wm')
            .where('((wm.workspace_id = :workspaceId AND wm.user_id = :userId) AND wm.id != :id)', {
                workspaceId: input.workspace_id,
                userId: input.user_id,
                id,
            })
            .andWhere('wm.deleted_at IS NULL')
            .getOne();

        return findUser;
    }

    private createPaginationQuery(
        query: WorkspaceMemberListQuery,
    ): SelectQueryBuilder<WorkspaceMember> {
        const queryBuilder = this.workspaceMembers
            .createQueryBuilder('workspaceMember')
            .select([
                'workspaceMember.id',
                'workspaceMember.workspace_id',
                'workspaceMember.user_id',
                'workspaceMember.position_id',
                'workspaceMember.joined_at',
                'workspaceMember.created_at',
                'workspaceMember.updated_at',
            ])
            .leftJoin('workspaceMember.workspace', 'workspace', 'workspace.deleted_at IS NULL')
            .leftJoin('workspaceMember.user', 'user', 'user.deleted_at IS NULL')
            .leftJoin('workspaceMember.position', 'position', 'position.deleted_at IS NULL')
            .addSelect([
                'workspace.id',
                'workspace.name',
                'workspace.slug',
                'workspace.logo_url',
                'user.id',
                'user.name',
                'user.avatar_url',
                'position.id',
                'position.name',
                'position.slug',
            ])
            .where('workspaceMember.deleted_at IS NULL');

        if (query.workspace_id) {
            queryBuilder.andWhere('workspaceMember.workspace_id = :workspaceId', {
                workspaceId: query.workspace_id,
            });
        }

        if (query.project_id) {
            queryBuilder.innerJoin(
                'user.project_memberships',
                'projectMember',
                'projectMember.deleted_at IS NULL AND projectMember.project_id = :projectId',
                { projectId: query.project_id },
            );
        }

        if (query.search) {
            queryBuilder.andWhere(
                '(LOWER(user.name) LIKE LOWER(:search) OR LOWER(position.name) LIKE LOWER(:search))',
                { search: `%${query.search}%` },
            );
        }

        return queryBuilder;
    }

    private async fetchPaginated(
        queryBuilder: SelectQueryBuilder<WorkspaceMember>,
        query: WorkspaceMemberListQuery,
    ): Promise<{ data: WorkspaceMember[]; meta: In_API_AttributMeta }> {
        const [data, totalItems] = await queryBuilder
            .orderBy(`workspaceMember.${query.sortBy}`, query.orderBy)
            .skip((query.page - 1) * query.limit)
            .take(query.limit)
            .getManyAndCount();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    findById(id: string): Promise<WorkspaceMember | null> {
        return this.workspaceMembers.findOne({
            where: { id, deleted_at: IsNull() },
            relations: ['user', 'position', 'workspace'],
            select: {
                id: true,
                workspace: {
                    id: true,
                    name: true,
                    logo_url: true,
                    slug: true,
                },
                user: {
                    id: true,
                    name: true,
                    nip: true,
                    email: true,
                },
                position: {
                    id: true,
                    name: true,
                    slug: true,
                },
                created_at: true,
                updated_at: true,
            },
        });
    }

    create(data: Partial<WorkspaceMember>): WorkspaceMember {
        return this.workspaceMembers.create(data);
    }

    save(member: WorkspaceMember): Promise<WorkspaceMember> {
        return this.workspaceMembers.save(member);
    }

    softDelete(member: WorkspaceMember): Promise<WorkspaceMember> {
        return this.workspaceMembers.save(member);
    }
}
