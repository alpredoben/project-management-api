import { In_DTO_ListQuery } from '../../interfaces/dto.interface';

export const TASK_SCHEDULER_SORT_FIELDS = [
    'start_time',
    'end_time',
    'actual_hours',
    'status',
    'created_at',
    'updated_at',
] as const;

export type TaskSchedulerSortField = (typeof TASK_SCHEDULER_SORT_FIELDS)[number];

export type TaskSchedulerListQuery = In_DTO_ListQuery<TaskSchedulerSortField> & {
    task_id?: string;
    user_id?: string;
    status?: string;
};
