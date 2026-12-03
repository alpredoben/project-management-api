import { In_DTO_ListQuery } from "../../interfaces/dto.interface";

export const PROJECT_ATTACHMENT_SORT_FIELDS = [
  "created_at",
  "updated_at",
  "file_name",
  "file_size",
  "description",
] as const;

export type FilterSortField = (typeof PROJECT_ATTACHMENT_SORT_FIELDS)[number];

export const PROJECT_ATTACHMENT_DESCRIPTION_MAX = 1000;

export type ProjectFileAttachmentResult = {
  id: string;
  description: string | null;
};

export type ProjectAttachmentListQuery = In_DTO_ListQuery<FilterSortField> &
  Partial<Record<FilterSortField, string>> & { project_id?: string };