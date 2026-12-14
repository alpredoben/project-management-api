import { IsNull, Repository } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import { TaskScheduler } from '../../database/entities/task_schedulers.entity';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { toPaginationResult } from '../../shared/utils/pagination.util';
import { TaskSchedulerListQuery } from './dto';

export class TaskSchedulerRepository {
    private readonly schedulers: Repository<TaskScheduler>;

    constructor() {
        this.schedulers = OpenDataSource.getRepository(TaskScheduler);
    }

    async fetchAll(): Promise<Partial<TaskScheduler>[]> {
        return this.schedulers
            .createQueryBuilder('scheduler')
            .select([
                'scheduler.id AS id',
                'scheduler.task_id AS task_id',
                'scheduler.user_id AS user_id',
                'scheduler.start_time AS start_time',
                'scheduler.end_time AS end_time',
                'scheduler.actual_hours AS actual_hours',
                'scheduler.status AS status',
                'scheduler.notes AS notes',
            ])
            .where('scheduler.deleted_at IS NULL')
            .orderBy('scheduler.start_time', 'ASC')
            .getRawMany();
    }

    async fetchPagination(query: TaskSchedulerListQuery): Promise<{
        data: TaskScheduler[];
        meta: In_API_AttributMeta;
    }> {
        const queryBuilder = this.schedulers
            .createQueryBuilder('scheduler')
            .select([
                'scheduler.id',
                'scheduler.task_id',
                'scheduler.user_id',
                'scheduler.start_time',
                'scheduler.end_time',
                'scheduler.actual_hours',
                'scheduler.status',
                'scheduler.notes',
                'scheduler.created_at',
                'scheduler.updated_at',
            ])
            .where('scheduler.deleted_at IS NULL');

        if (query.task_id) {
            queryBuilder.andWhere('scheduler.task_id = :task_id', {
                task_id: query.task_id,
            });
        }

        if (query.user_id) {
            queryBuilder.andWhere('scheduler.user_id = :user_id', {
                user_id: query.user_id,
            });
        }

        if (query.status) {
            queryBuilder.andWhere('scheduler.status = :status', {
                status: query.status,
            });
        }

        if (query.search) {
            queryBuilder.andWhere(
                `(
          CAST(scheduler.status AS TEXT) ILIKE :search
          OR scheduler.notes ILIKE :search
        )`,
                { search: `%${query.search}%` },
            );
        }

        const [data, totalItems] = await queryBuilder
            .orderBy(`scheduler.${query.sortBy}`, query.orderBy)
            .skip((query.page - 1) * query.limit)
            .take(query.limit)
            .getManyAndCount();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    findById(id: string): Promise<TaskScheduler | null> {
        return this.schedulers.findOne({
            where: {
                id,
                deleted_at: IsNull(),
            },
            select: {
                id: true,
                task_id: true,
                user_id: true,
                start_time: true,
                end_time: true,
                actual_hours: true,
                status: true,
                notes: true,
                created_at: true,
                updated_at: true,
            },
        });
    }

    create(data: Partial<TaskScheduler>): TaskScheduler {
        return this.schedulers.create(data);
    }

    save(data: TaskScheduler): Promise<TaskScheduler> {
        return this.schedulers.save(data);
    }

    softDelete(data: TaskScheduler): Promise<TaskScheduler> {
        return this.schedulers.save(data);
    }
}
