import { TaskStatus } from '../../database/entities/task_status.entity';
import { existsError, notFoundError } from '../../shared/utils/error.util';
import { TaskStatusListQuery } from './dto';
import { TaskStatusRepository } from './repository';

export class TaskStatusService {
    private readonly repository: TaskStatusRepository;

    constructor() {
        this.repository = new TaskStatusRepository();
    }

    makeObject(result: TaskStatus): Partial<TaskStatus> {
        return {
            id: result.id,
            name: result.name,
            description: result.description,
            color_code: result.color_code,
            created_at: result.created_at,
            updated_at: result.updated_at,
        };
    }

    fetchPagination(query: TaskStatusListQuery) {
        return this.repository.fetchPagination(query);
    }

    fetchAll() {
        return this.repository.fetchAll();
    }

    async findById(id: string): Promise<TaskStatus> {
        const status = await this.repository.findById(id);
        if (!status) throw notFoundError('status tugas');
        return status;
    }

    async create(input: Partial<TaskStatus>): Promise<Partial<TaskStatus>> {
        if (input.name !== undefined && (await this.repository.findByName(input.name))) {
            throw existsError('status tugas');
        }

        try {
            const result = await this.repository.save(this.repository.create(input));
            return this.makeObject(result);
        } catch (error) {
            if (this.isUniqueConstraintError(error)) {
                throw existsError('status tugas');
            }
            throw error;
        }
    }

    async update(id: string, input: Partial<TaskStatus>): Promise<Partial<TaskStatus>> {
        const found = await this.findById(id);

        if (
            input.name !== undefined &&
            input.name !== found.name &&
            (await this.repository.findByName(input.name))
        ) {
            throw existsError('status tugas');
        }

        if (input.name !== undefined) found.name = input.name;
        if (input.color_code !== undefined) found.color_code = input.color_code;
        if (input.sequence_order !== undefined) {
            found.sequence_order = input.sequence_order;
        }

        try {
            const result = await this.repository.save({
                ...found,
                updated_at: input.updated_at ?? found.updated_at,
                updated_by: input.updated_by ?? found.updated_by,
            });
            return this.makeObject(result);
        } catch (error) {
            if (this.isUniqueConstraintError(error)) {
                throw existsError('status tugas');
            }
            throw error;
        }
    }

    async delete(id: string, audit: Partial<TaskStatus>): Promise<{ id: string; name: string }> {
        const result = await this.findById(id);
        await this.repository.softDelete({ ...result, ...audit });
        return {
            id: result.id,
            name: result.name,
        };
    }

    private isUniqueConstraintError(error: unknown): boolean {
        return (
            typeof error === 'object' &&
            error !== null &&
            'driverError' in error &&
            typeof error.driverError === 'object' &&
            error.driverError !== null &&
            'code' in error.driverError &&
            ['23505', 'ER_DUP_ENTRY', 1062].includes(error.driverError.code as string | number)
        );
    }
}

export const taskStatusService = new TaskStatusService();
