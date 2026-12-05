import { IsNull, Repository, SelectQueryBuilder, In } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { toPaginationResult } from '../../shared/utils/pagination.util';
import { ProjectMemberListQuery } from './dto';
import { ProjectMember } from '../../database/entities';

type Paginated = { data: ProjectMember[]; meta: In_API_AttributMeta };
type AuditUpdate = Pick<Partial<ProjectMember>, 'updated_at' | 'updated_by'>;

export class ProjectMemberRepository {
    private readonly repository: Repository<ProjectMember>;

    constructor() {
        this.repository = OpenDataSource.getRepository(ProjectMember);
    }

    async fetchPagination(query: ProjectMemberListQuery): Promise<Paginated> {
        return this.fetchPaginated(this.createPaginationQuery(query), query);
    }

    async fetchByProjectId(projectId: string, query: ProjectMemberListQuery): Promise<Paginated> {
        const queryBuilder = this.createPaginationQuery(query).andWhere(
            'pm.project_id = :projectId',
            { projectId },
        );
        return this.fetchPaginated(queryBuilder, query);
    }

    /**
     * Cek apakah user sudah menjadi member AKTIF di project.
     * Kedua parameter wajib: versi lama membuang field undefined sehingga
     * query bisa jatuh menjadi "user_id saja" dan salah mendeteksi duplikat
     * di project lain.
     */
    existUser(projectId: string, userId: string): Promise<ProjectMember | null> {
        return this.repository.findOne({
            where: { project_id: projectId, user_id: userId, deleted_at: IsNull() },
            select: { id: true },
        });
    }

    existOnUpdateUser(
        id: string,
        projectId: string,
        userId: string,
    ): Promise<ProjectMember | null> {
        return this.repository
            .createQueryBuilder('pm')
            .select('pm.id')
            .where('pm.project_id = :projectId', { projectId })
            .andWhere('pm.user_id = :userId', { userId })
            .andWhere('pm.id != :id', { id })
            .andWhere('pm.deleted_at IS NULL')
            .getOne();
    }

    private createPaginationQuery(
        query: ProjectMemberListQuery,
    ): SelectQueryBuilder<ProjectMember> {
        const queryBuilder = this.repository
            .createQueryBuilder('pm')
            .select([
                'pm.id',
                'pm.project_id',
                'pm.user_id',
                'pm.role_id',
                'pm.person_in_charge',
                'pm.created_at',
                'pm.updated_at',
            ])
            .leftJoin('pm.project', 'p')
            .leftJoin('pm.user', 'u')
            .leftJoin('pm.role', 'r')
            .addSelect(['p.id', 'p.name', 'u.id', 'u.name', 'r.id', 'r.name', 'r.slug'])
            .where('pm.deleted_at IS NULL');

        if (query.search) {
            // escape wildcard LIKE agar "%" / "_" dari user dianggap literal
            const escaped = query.search.replace(/[\\%_]/g, '\\$&');
            queryBuilder.andWhere(
                '(LOWER(u.name) LIKE LOWER(:search) OR LOWER(p.name) LIKE LOWER(:search))',
                { search: `%${escaped}%` },
            );
        }

        if (query.project_id) {
            queryBuilder.andWhere('pm.project_id = :projectId', {
                projectId: query.project_id,
            });
        }

        return queryBuilder;
    }

    private async fetchPaginated(
        queryBuilder: SelectQueryBuilder<ProjectMember>,
        query: ProjectMemberListQuery,
    ): Promise<Paginated> {
        const [data, totalItems] = await queryBuilder
            .orderBy(`pm.${query.sortBy}`, query.orderBy)
            // tie-breaker supaya urutan antar halaman stabil
            .addOrderBy('pm.id', 'ASC')
            .skip((query.page - 1) * query.limit)
            .take(query.limit)
            .getManyAndCount();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    findById(id: string): Promise<ProjectMember | null> {
        return this.repository.findOne({
            where: { id, deleted_at: IsNull() },
            relations: ['user', 'project', 'role'],
            select: {
                id: true,
                project_id: true,
                user_id: true,
                role_id: true,
                project: { id: true, name: true },
                user: { id: true, name: true, nip: true, email: true },
                role: { id: true, name: true, slug: true },
                person_in_charge: true,
                created_at: true,
                updated_at: true,
            },
        });
    }

    /** Member aktif di project berdasarkan daftar user_id. */
    findCurrentMembers(projectId: string, userIds: string[]): Promise<ProjectMember[]> {
        if (userIds.length === 0) return Promise.resolve([]);
        return this.repository.find({
            where: { project_id: projectId, user_id: In(userIds), deleted_at: IsNull() },
        });
    }

    /**
     * Set PIC secara atomik: semua PIC lama di project di-reset,
     * lalu user yang dipilih dijadikan PIC.
     */
    async setPersonInCharge(
        projectId: string,
        userIds: string[],
        audit: AuditUpdate,
    ): Promise<void> {
        await this.repository.manager.transaction(async (manager) => {
            const repo = manager.getRepository(ProjectMember);

            await repo.update(
                { project_id: projectId, person_in_charge: true, deleted_at: IsNull() },
                { person_in_charge: false, ...audit },
            );

            await repo.update(
                { project_id: projectId, user_id: In(userIds), deleted_at: IsNull() },
                { person_in_charge: true, ...audit },
            );
        });
    }

    create(data: Partial<ProjectMember>): ProjectMember {
        return this.repository.create(data);
    }

    save(member: ProjectMember): Promise<ProjectMember> {
        return this.repository.save(member);
    }

    async update(id: string, data: Partial<ProjectMember>): Promise<void> {
        await this.repository.update({ id, deleted_at: IsNull() }, data);
    }

    /** Soft delete: hanya menulis kolom audit, tidak menyimpan ulang relasi. */
    async softDelete(id: string, audit: Partial<ProjectMember>): Promise<void> {
        await this.repository.update(
            { id, deleted_at: IsNull() },
            { deleted_at: audit.deleted_at, deleted_by: audit.deleted_by },
        );
    }
}
