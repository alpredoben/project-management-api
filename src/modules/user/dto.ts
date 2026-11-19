import { User } from "../../database/entities/user.entity";
import { In_DTO_ListQuery } from "../../interfaces/dto.interface";

export const USER_SORT_FIELDS = [
  "name",
  "nip",
  "email",
  "phone_number",
  "is_active",
  "created_at",
  "updated_at",
] as const;

export type UserSortField = (typeof USER_SORT_FIELDS)[number];
export type UserListQuery = In_DTO_ListQuery<UserSortField>;
export type CreateUserInput = Pick<
  User,
  "name" | "email" | "password"
> & { nip: string } & Partial<User>;
