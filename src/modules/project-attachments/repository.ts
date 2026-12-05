import { Repository } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import { ProjectAttachmentListQuery } from './dto';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { toPaginationResult } from '../../shared/utils/pagination.util';
import { ProjectAttachment } from '../../database/entities';

export class ProjectAttachmentsRepository {
    private readonly repo: Repository<ProjectAttachment>;

    constructor() {
        this.repo = OpenDataSource.getRepository(ProjectAttachment);
    }

    async fetchPagination(
        query: ProjectAttachmentListQuery,
    ): Promise<{ data: ProjectAttachment[]; meta: In_API_AttributMeta }> {
        const queryBuilder = this.repo
            .createQueryBuilder('p')
            .select([
                'p.id',
                'p.file_name',
                'p.file_size',
                'p.description',
                'p.project_id',
                'p.created_at',
                'p.updated_at',
            ]);

        if (query.project_id) {
            queryBuilder.andWhere('p.project_id = :id', { id: query.project_id });
        }

        if (query.search && query.search != '') {
            queryBuilder.andWhere(
                '(LOWER(p.description) LIKE LOWER(:search) OR LOWER(p.file_name) LIKE LOWER(:search))',
                { search: `%${query.search}%` },
            );
        }

        const [data, totalItems] = await queryBuilder
            .orderBy(`p.${query.sortBy}`, query.orderBy)
            .skip((query.page - 1) * query.limit)
            .take(query.limit)
            .getManyAndCount();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    createAttachment(data: Partial<ProjectAttachment>): Promise<ProjectAttachment> {
        return this.repo.save(this.repo.create(data));
    }

    findAttachmentById(projectId: string, attachmentId: string): Promise<ProjectAttachment | null> {
        return this.repo.findOne({ where: { id: attachmentId, project_id: projectId } });
    }

    /** Tabel lampiran tidak punya deleted_at -> hapus permanen. */
    async deleteAttachment(id: string): Promise<void> {
        await this.repo.delete({ id });
    }
}
