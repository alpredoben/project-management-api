import { IsNull, Repository } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import { Milestone } from '../../database/entities/milestone.entity';
import { Task } from '../../database/entities/task.entity';
import { TaskStatusHistory } from '../../database/entities/task_status_history.entity';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { toPaginationResult } from '../../shared/utils/pagination.util';
import {
    TASK_FILTER_FIELDS,
    TaskFilterField,
    TaskChangeStatusOutcome,
    TaskListQuery,
    TaskStatusSnapshot,
} from './dto';
import { PROJECT_TASK_FILTER_FIELDS, ProjectTaskListQuery } from '../projects/dto';

type ChangeStatusRepoResult = {
    outcome: TaskChangeStatusOutcome | 'not_found';
    task: TaskStatusSnapshot | null;
};

const FILTER_COLUMNS: Record<TaskFilterField, string> = {
    project_id: 'task.project_id',
    milestone_id: 'task.milestone_id',
    task_type_id: 'task.task_type_id',
    task_status_id: 'task.task_status_id',
    priority: 'task.priority',
};

const TASK_COLUMNS = [
    'task.id',
    'task.project_id',
    'task.milestone_id',
    'task.task_type_id',
    'task.task_status_id',
    'task.task_key',
    'task.title',
    'task.description',
    'task.priority',
    'task.estimated_hours',
    'task.start_date',
    'task.end_date',
    'task.mom_number',
    'task.mom_date',
    'task.version',
    'task.created_at',
    'task.updated_at',
];

const RELATION_COLUMNS = [
    'project.id',
    'project.name',
    'project.key',
    'milestone.id',
    'milestone.title',
    'taskType.id',
    'taskType.name',
    'taskStatus.id',
    'taskStatus.name',
    'taskStatus.color_code',
    'taskStatus.sequence_order',
];

export class TaskRepository {
    private readonly tasks: Repository<Task>;

    constructor() {
        this.tasks = OpenDataSource.getRepository(Task);
    }

    private baseQuery() {
        return this.tasks
            .createQueryBuilder('task')
            .select(TASK_COLUMNS)
            .leftJoin('task.project', 'project')
            .leftJoin('task.milestone', 'milestone')
            .leftJoin('task.task_type', 'taskType')
            .leftJoin('task.task_status', 'taskStatus')
            .addSelect(RELATION_COLUMNS)
            .where('task.deleted_at IS NULL');
    }

    async fetchPagination(
        query: TaskListQuery,
    ): Promise<{ data: Task[]; meta: In_API_AttributMeta }> {
        const queryBuilder = this.baseQuery();

        if (query.search && query.search != '') {
            queryBuilder.andWhere(
                '(LOWER(task.title) LIKE LOWER(:search) OR LOWER(task.task_key) LIKE LOWER(:search))',
                { search: `%${query.search}%` },
            );
        }

        for (const field of TASK_FILTER_FIELDS) {
            const value = query[field];
            if (value && value != '') {
                queryBuilder.andWhere(`${FILTER_COLUMNS[field]} = :${field}`, {
                    [field]: value,
                });
            }
        }

        const [data, totalItems] = await queryBuilder
            .orderBy(`task.${query.sortBy}`, query.orderBy)
            .skip((query.page - 1) * query.limit)
            .take(query.limit)
            .getManyAndCount();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    async fetchTasksMilestonesPagination(
        query: ProjectTaskListQuery,
    ): Promise<{ data: Record<string, any>[]; meta: In_API_AttributMeta }> {
        const SORT_COLUMNS: Record<string, string> = {
            task_name: 'task.title',
            milestone_name: 'milestone.title',
            type_name: 'taskType.name',
            status_name: 'taskStatus.name',
        };

        const FILTER_COLUMNS_CONDITION: Record<
            (typeof PROJECT_TASK_FILTER_FIELDS)[number],
            string
        > = {
            project_id: 'task.project_id',
            milestone_id: 'task.milestone_id',
            task_type_id: 'task.task_type_id',
            task_status_id: 'task.task_status_id',
        };

        const queryBuilder = this.tasks
            .createQueryBuilder('task')
            .leftJoin('task.milestone', 'milestone')
            .leftJoin('task.task_type', 'taskType')
            .leftJoin('task.task_status', 'taskStatus')
            .where('task.deleted_at IS NULL');

        if (query.search && query.search !== '') {
            queryBuilder.andWhere(
                `(LOWER(task.title) LIKE LOWER(:search)
        OR LOWER(milestone.title) LIKE LOWER(:search)
        OR LOWER(taskType.name) LIKE LOWER(:search)
        OR LOWER(taskStatus.name) LIKE LOWER(:search))`,
                { search: `%${query.search}%` },
            );
        }

        for (const field of PROJECT_TASK_FILTER_FIELDS) {
            const value = query[field];
            if (value && value !== '') {
                queryBuilder.andWhere(`${FILTER_COLUMNS_CONDITION[field]} = :${field}`, {
                    [field]: value,
                });
            }
        }

        // Hitung total sebelum select/limit diterapkan
        const totalItems = await queryBuilder.clone().getCount();

        const data = await queryBuilder
            .select('task.id', 'id')
            .addSelect('task.title', 'task_name')
            .addSelect('milestone.id', 'milestone_id')
            .addSelect('milestone.title', 'milestone_name')
            .addSelect('taskType.name', 'type_name')
            .addSelect('taskStatus.name', 'status_name')
            .addSelect('taskStatus.color_code', 'color_code')
            .orderBy(SORT_COLUMNS[query.sortBy] ?? 'task.title', query.orderBy)
            .addOrderBy('task.id', 'ASC') // urutan stabil untuk paginasi
            .offset((query.page - 1) * query.limit)
            .limit(query.limit)
            .getRawMany();

        return toPaginationResult(data, query.page, query.limit, totalItems);
    }

    /**
     * Daftar task milik satu proyek (opsional: satu status) beserta jumlahnya.
     * Tanpa paginasi, diurutkan berdasarkan urutan status lalu terbaru.
     */
    async fetchTracking(projectId: string): Promise<Partial<Task>[]> {
        const result = this.tasks.find({
            where: { project_id: projectId, deleted_at: IsNull() },
            relations: ['task_status', 'task_type', 'task_assigners', 'task_assigners.user'],
            select: {
                id: true,
                title: true,
                start_date: true,
                end_date: true,
                description: true,
                task_assigners: {
                    id: true,
                    user: {
                        id: true,
                        name: true,
                        avatar_url: true,
                    },
                },
                task_status: {
                    id: true,
                    name: true,
                    color_code: true,
                },
                task_type: {
                    id: true,
                    name: true,
                },
                created_at: true,
                updated_at: true,
                estimated_hours: true,
                version: true,
            },
        });
        return result;
    }

    findById(id: string, complex: boolean = true): Promise<Task | null> {
        if (!complex) {
            return this.tasks.findOne({
                where: { id, deleted_at: IsNull() },
                select: {
                    id: true,
                    project_id: true,
                    milestone_id: true,
                    task_type_id: true,
                    task_status_id: true,
                    task_key: true,
                    title: true,
                    description: true,
                    priority: true,
                    estimated_hours: true,
                    start_date: true,
                    end_date: true,
                    mom_number: true,
                    mom_date: true,
                    version: true,
                    created_at: true,
                    updated_at: true,
                },
            });
        }

        return this.tasks.findOne({
            where: { id, deleted_at: IsNull() },
            relations: ['project', 'milestone', 'task_type', 'task_status'],
            select: {
                id: true,
                project_id: true,
                milestone_id: true,
                task_type_id: true,
                task_status_id: true,
                task_key: true,
                title: true,
                description: true,
                priority: true,
                estimated_hours: true,
                start_date: true,
                end_date: true,
                mom_number: true,
                mom_date: true,
                version: true,
                created_at: true,
                updated_at: true,
                project: { id: true, name: true, key: true },
                milestone: { id: true, title: true },
                task_type: { id: true, name: true, description: true },
                task_status: {
                    id: true,
                    name: true,
                    color_code: true,
                    sequence_order: true,
                },
            },
        });
    }

    /**
     * Entity penuh tanpa relasi, khusus untuk proses update/delete.
     * Kolom FK ikut terambil dan tidak ditimpa objek relasi saat save().
     */
    findEntityById(id: string): Promise<Task | null> {
        return this.tasks.findOne({ where: { id, deleted_at: IsNull() } });
    }

    /**
     * Cari task aktif dengan title sama (case-insensitive) pada proyek yang sama.
     * Jika excludeId diisi, task dengan ID tersebut diabaikan (untuk update).
     */
    findByTitle(title: string, projectId: string, excludeId?: string): Promise<Task | null> {
        const queryBuilder = this.tasks
            .createQueryBuilder('task')
            .select(['task.id'])
            .where('task.deleted_at IS NULL')
            .andWhere('task.project_id = :projectId', { projectId })
            .andWhere('LOWER(task.title) = LOWER(:title)', { title: title.trim() });

        if (excludeId) {
            queryBuilder.andWhere('task.id != :excludeId', { excludeId });
        }

        return queryBuilder.getOne();
    }

    /** Ringkasan ringan task untuk respons change-status. */
    private toSnapshot(task: Task): TaskStatusSnapshot {
        return {
            id: task.id,
            task_status_id: task.task_status_id ?? null,
            version: task.version,
            updated_at: task.updated_at,
        };
    }

    /** True jika milestone aktif tersebut milik project yang dimaksud. */
    async milestoneBelongsToProject(milestoneId: string, projectId: string): Promise<boolean> {
        const total = await OpenDataSource.getRepository(Milestone).count({
            where: {
                id: milestoneId,
                project_id: projectId,
                deleted_at: IsNull(),
            },
        });
        return total > 0;
    }

    /** Simpan task + histori status awal dalam satu transaksi. */
    async createWithHistory(data: Partial<Task>): Promise<Task> {
        return OpenDataSource.transaction(async (manager) => {
            const tasks = manager.getRepository(Task);
            const saved = await tasks.save(tasks.create(data));

            await manager.getRepository(TaskStatusHistory).insert({
                task_id: saved.id,
                from_status_id: null,
                to_status_id: saved.task_status_id,
                changed_by: data.created_by ?? null,
                idempotency_key: null,
            });
            return saved;
        });
    }

    /**
     * Ubah status task secara atomik:
     * lock baris (FOR UPDATE) -> cek idempotency/no-op -> cek versi
     * -> UPDATE bersyarat versi -> INSERT histori, semuanya dalam satu transaksi.
     */
    async changeStatus(params: {
        id: string;
        taskStatusId: string;
        expectedVersion: number;
        audit: Partial<Task>;
        idempotencyKey: string | null;
    }): Promise<ChangeStatusRepoResult> {
        const { id, taskStatusId, expectedVersion, audit, idempotencyKey } = params;
        const snapshotSelect = {
            id: true,
            task_status_id: true,
            version: true,
            updated_at: true,
        } as const;

        return OpenDataSource.transaction<ChangeStatusRepoResult>(async (manager) => {
            const tasks = manager.getRepository(Task);
            const histories = manager.getRepository(TaskStatusHistory);

            const current = await tasks.findOne({
                where: { id, deleted_at: IsNull() },
                select: snapshotSelect,
                lock: { mode: 'pessimistic_write' },
            });
            if (!current) return { outcome: 'not_found', task: null };

            const currentSnapshot = this.toSnapshot(current);

            // Retry dengan Idempotency-Key yang sudah diproses -> hasil sama
            if (idempotencyKey) {
                const seen = await histories.count({
                    where: { task_id: id, idempotency_key: idempotencyKey },
                });
                if (seen > 0) return { outcome: 'noop', task: currentSnapshot };
            }

            // Status sudah sama -> no-op (200), tanpa menulis ke DB
            if (current.task_status_id === taskStatusId) {
                return { outcome: 'noop', task: currentSnapshot };
            }

            // Versi klien basi -> konflik
            if (current.version !== expectedVersion) {
                return { outcome: 'conflict', task: currentSnapshot };
            }

            const result = await tasks
                .createQueryBuilder()
                .update(Task)
                .set({
                    task_status_id: taskStatusId,
                    ...(audit.updated_by !== undefined && {
                        updated_by: audit.updated_by,
                    }),
                    ...(audit.updated_at !== undefined && {
                        updated_at: audit.updated_at,
                    }),
                    version: () => 'version + 1',
                })
                .where('id = :id AND version = :version AND deleted_at IS NULL', {
                    id,
                    version: expectedVersion,
                })
                .execute();

            if (!result.affected) {
                return { outcome: 'conflict', task: currentSnapshot };
            }

            await histories.insert({
                task_id: id,
                from_status_id: current.task_status_id ?? null,
                to_status_id: taskStatusId,
                changed_by: audit.updated_by ?? null,
                idempotency_key: idempotencyKey,
            });

            const updated = await tasks.findOneOrFail({
                where: { id },
                select: snapshotSelect,
            });
            return { outcome: 'updated', task: this.toSnapshot(updated) };
        });
    }

    create(data: Partial<Task>): Task {
        return this.tasks.create(data);
    }

    save(task: Task): Promise<Task> {
        return this.tasks.save(task);
    }

    softDelete(task: Task): Promise<Task> {
        return this.tasks.save(task);
    }
}
