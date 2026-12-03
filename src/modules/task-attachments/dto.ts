import { In_DTO_ListQuery } from "../../interfaces/dto.interface";

export const TASK_ATTACHMENT_SORT_FIELDS = [
  "created_at",
  "updated_at",
  "file_name",
  "file_size",
  "description",
] as const;

export type FilterSortField = (typeof TASK_ATTACHMENT_SORT_FIELDS)[number];

export const TASK_ATTACHMENT_DESCRIPTION_MAX = 1000;

export type TaskFileAttachmentResult = {
  id: string;
  description: string | null;
};

export type TaskAttachmentListQuery = In_DTO_ListQuery<FilterSortField> &
  Partial<Record<FilterSortField, string>> & { task_id?: string };