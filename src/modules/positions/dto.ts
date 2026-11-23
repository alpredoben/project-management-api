import { In_DTO_ListQuery } from "../../interfaces/dto.interface";

export const POSITION_SORT_FIELDS = [
  "name",
  "slug",
  "created_at",
  "updated_at",
] as const;

export type PositionSortField = (typeof POSITION_SORT_FIELDS)[number];
export type PositionListQuery = In_DTO_ListQuery<PositionSortField>;