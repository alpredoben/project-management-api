import { Repository } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import { TaskAttachmentListQuery } from './dto';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { toPaginationResult } from '../../shared/utils/pagination.util';
import { TaskAttachment } from '../../database/entities';

export class TaskAttachmentsRepository {
    private readonly repo: Repository<TaskAttachment>;

    constructor() {
        this.repo = OpenDataSource.getRepository(TaskAttachment);
    }

    async fetchPagination(
        query: TaskAttachmentListQuery,
    ): Promise<{ data: TaskAttachment[]; meta: In_API_AttributMeta }> {
        const queryBuilder = this.repo
            .createQueryBuilder('ta')
            .select([
                'ta.id',
                'ta.file_name',
                'ta.file_size',
                'ta.description',
                'ta.task_id',
                'ta.created_at',
                'ta.updated_at',
            ]);

        if (query.task_id) {
            queryBuilder.andWhere('ta.task_id = :taskId', { taskId: query.task_id });
        }

        if (query.search && query.search != '') {
            queryBuilder.andWhere(
                '(LOWER(ta.description) LIKE LOWER(:search) OR LOWER(ta.file_name) LIKE LOWER(:search))',
                { search: `%${query.search}%` },
            );
        }

        const [data, totalItems] = await queryBuilder
            .orderBy(`ta.${query.sortBy}`, query.orderBy)
            .skip((query.page - 1) * query.limit)
            .take(query.limit)
            .getManyAndCount();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    createAttachment(data: Partial<TaskAttachment>): Promise<TaskAttachment> {
        return this.repo.save(this.repo.create(data));
    }

    findAttachmentById(taskId: string, attachmentId: string): Promise<TaskAttachment | null> {
        return this.repo.findOne({ where: { id: attachmentId, task_id: taskId } });
    }

    /** Tabel lampiran tidak punya deleted_at -> hapus permanen. */
    async deleteAttachment(id: string): Promise<void> {
        await this.repo.delete({ id });
    }
}
