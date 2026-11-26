import { In_DTO_ListQuery } from "../../interfaces/dto.interface";

export const TASK_SORT_FIELDS = [
  "title",
  "task_key",
  "priority",
  "estimated_hours",
  "project_id",
  "milestone_id",
  "task_type_id",
  "task_status_id",
  "user_requested_id",
  "start_date",
  "end_date",
  "created_at",
  "updated_at",
] as const;

export type TaskSortField = (typeof TASK_SORT_FIELDS)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "critical"] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** Filter berbentuk UUID. */
export const TASK_UUID_FILTER_FIELDS = [
  "project_id",
  "milestone_id",
  "task_type_id",
  "task_status_id",
  "user_requested_id",
] as const;

export const TASK_FILTER_FIELDS = [
  ...TASK_UUID_FILTER_FIELDS,
  "priority",
] as const;

export type TaskFilterField = (typeof TASK_FILTER_FIELDS)[number];
export type TaskListQuery = In_DTO_ListQuery<TaskSortField> &
  Partial<Record<TaskFilterField, string>>;

export type TaskTrackingQuery = {
  project_id: string;
  task_status_id?: string;
};
