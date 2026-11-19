import { Repository } from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { Role } from "../../database/entities/role.entity";
import { User } from "../../database/entities/user.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import { UserListQuery } from "./dto";

const SORT_COLUMNS = {
  name: "user.name",
  nip: "user.nip",
  email: "user.email",
  phone_number: "user.phone_number",
  is_active: "user.is_active",
  created_at: "user.created_at",
  updated_at: "user.updated_at",
} as const;

const SAFE_USER_FIELDS = [
  "user.id",
  "user.name",
  "user.nip",
  "user.email",
  "user.phone_number",
  "user.avatar_url",
  "user.is_active",
  "user.is_email_verified",
  "user.last_login_at",
  "user.created_at",
  "user.updated_at",
];

export class UserRepository {
  private readonly users: Repository<User>;
  private readonly roles: Repository<Role>;

  constructor() {
    this.users = OpenDataSource.getRepository(User);
    this.roles = OpenDataSource.getRepository(Role);
  }

  async fetchPagination(
    query: UserListQuery,
  ): Promise<{ data: User[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.users
      .createQueryBuilder("user")
      .leftJoin("user.roles", "role")
      .select(SAFE_USER_FIELDS)
      .addSelect(["role.id", "role.name", "role.slug"]);

    if (query.search) {
      queryBuilder.andWhere(
        `(
          LOWER(user.name) LIKE LOWER(:search)
          OR LOWER(user.email) LIKE LOWER(:search)
          OR LOWER(user.nip) LIKE LOWER(:search)
          OR LOWER(COALESCE(user.phone_number, '')) LIKE LOWER(:search)
        )`,
        { search: `%${query.search}%` },
      );
    }

    const [data, totalItems] = await queryBuilder
      .orderBy(SORT_COLUMNS[query.sortBy], query.orderBy)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  findById(id: string): Promise<User | null> {
    return this.users
      .createQueryBuilder("user")
      .leftJoin("user.roles", "role")
      .select(SAFE_USER_FIELDS)
      .addSelect(["role.id", "role.name", "role.slug"])
      .where("user.id = :id", { id })
      .getOne();
  }

  findForPassword(id: string): Promise<User | null> {
    return this.users.findOne({
      where: { id, is_active: true },
      select: ["id", "password", "is_active"],
    });
  }

  findConflict(
    email?: string,
    nip?: string,
    excludedUserId?: string,
  ): Promise<User | null> {
    const queryBuilder = this.users
      .createQueryBuilder("user")
      .select("user.id");
    const conditions: string[] = [];
    const parameters: Record<string, string> = {};

    if (email !== undefined) {
      conditions.push("LOWER(user.email) = LOWER(:email)");
      parameters["email"] = email;
    }
    if (nip !== undefined) {
      conditions.push("user.nip = :nip");
      parameters["nip"] = nip;
    }
    if (conditions.length === 0) return Promise.resolve(null);
    queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);

    if (excludedUserId) {
      queryBuilder.andWhere("user.id <> :excludedUserId", { excludedUserId });
    }

    return queryBuilder.getOne();
  }

  findRolesByIds(ids: string[]): Promise<Role[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.roles
      .createQueryBuilder("role")
      .where("role.id IN (:...ids)", { ids })
      .getMany();
  }

  create(data: Partial<User>): User {
    return this.users.create(data);
  }

  save(user: User): Promise<User> {
    return this.users.save(user);
  }
}
