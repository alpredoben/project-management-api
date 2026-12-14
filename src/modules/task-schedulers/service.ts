import { TaskScheduler } from '../../database/entities/task_schedulers.entity';
import { notFoundError } from '../../shared/utils/error.util';
import { TaskSchedulerListQuery } from './dto';
import { TaskSchedulerRepository } from './repository';

export class TaskSchedulerService {
    private readonly repository: TaskSchedulerRepository;

    constructor() {
        this.repository = new TaskSchedulerRepository();
    }

    makeObject(result: TaskScheduler): Partial<TaskScheduler> {
        return {
            id: result.id,
            task_id: result.task_id,
            user_id: result.user_id,
            start_time: result.start_time,
            end_time: result.end_time,
            actual_hours: result.actual_hours,
            status: result.status,
            notes: result.notes,
            created_at: result.created_at,
            updated_at: result.updated_at,
        };
    }

    fetchAll() {
        return this.repository.fetchAll();
    }

    fetchPagination(query: TaskSchedulerListQuery) {
        return this.repository.fetchPagination(query);
    }

    async findById(id: string): Promise<TaskScheduler> {
        const scheduler = await this.repository.findById(id);

        if (!scheduler) {
            throw notFoundError('task scheduler');
        }

        return scheduler;
    }

    async create(input: Partial<TaskScheduler>): Promise<Partial<TaskScheduler>> {
        this.validateTimeRange(input.start_time, input.end_time);

        const result = await this.repository.save(this.repository.create(input));

        return this.makeObject(result);
    }

    async update(id: string, input: Partial<TaskScheduler>): Promise<Partial<TaskScheduler>> {
        const found = await this.findById(id);

        const startTime = input.start_time ?? found.start_time;
        const endTime = input.end_time ?? found.end_time;

        this.validateTimeRange(startTime, endTime);

        if (input.task_id !== undefined) found.task_id = input.task_id;
        if (input.user_id !== undefined) found.user_id = input.user_id;
        if (input.start_time !== undefined) found.start_time = input.start_time;
        if (input.end_time !== undefined) found.end_time = input.end_time;
        if (input.actual_hours !== undefined) {
            found.actual_hours = input.actual_hours;
        }
        if (input.status !== undefined) found.status = input.status;
        if (input.notes !== undefined) found.notes = input.notes;

        const result = await this.repository.save({
            ...found,
            updated_at: input.updated_at ?? found.updated_at,
            updated_by: input.updated_by ?? found.updated_by,
        });

        return this.makeObject(result);
    }

    async delete(id: string, audit: Partial<TaskScheduler>): Promise<{ id: string }> {
        const result = await this.findById(id);

        await this.repository.softDelete({
            ...result,
            ...audit,
        });

        return { id: result.id };
    }

    private validateTimeRange(startTime?: Date, endTime?: Date): void {
        if (!startTime || !endTime) {
            throw new Error('start_time dan end_time wajib diisi');
        }

        if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
            throw new Error('Format start_time atau end_time tidak valid');
        }

        if (endTime <= startTime) {
            throw new Error('end_time harus lebih besar dari start_time');
        }
    }
}

export const taskSchedulerService = new TaskSchedulerService();
