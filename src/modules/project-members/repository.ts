import {
  IsNull,
  FindOptionsWhere,
  Repository,
  SelectQueryBuilder,
} from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import { ProjectMemberListQuery } from "./dto";
import { ProjectMembers } from "../../database/entities/project_members.entity";

export class ProjectMemberRepository {
  private readonly repository: Repository<ProjectMembers>;

  constructor() {
    this.repository = OpenDataSource.getRepository(ProjectMembers);
  }

  async fetchPagination(
    query: ProjectMemberListQuery,
  ): Promise<{ data: ProjectMembers[]; meta: In_API_AttributMeta }> {
    return this.fetchPaginated(this.createPaginationQuery(query), query);
  }

  async fetchByProjectId(
    projectId: string,
    query: ProjectMemberListQuery,
  ): Promise<{ data: ProjectMembers[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.createPaginationQuery(query).andWhere(
      "pm.project_id = :projectId",
      { projectId },
    );

    return this.fetchPaginated(queryBuilder, query);
  }

  async existUser(
    where: FindOptionsWhere<ProjectMembers>,
  ): Promise<ProjectMembers | null> {
    if (!where || Object.keys(where).length === 0) {
      return null;
    }

    const cleanWhere = Object.fromEntries(
      Object.entries(where).filter(([, value]) => value !== undefined),
    ) as FindOptionsWhere<ProjectMembers>;

    if (Object.keys(cleanWhere).length === 0) {
      return null;
    }

    return this.repository.findOne({
      where: cleanWhere,
    });
  }

  async existOnUpdateUser(id: string, input: Partial<ProjectMembers>): Promise<ProjectMembers | null> {
    const findUser = await this.repository
      .createQueryBuilder('pm')
      .where(
        '((pm.project_id = :projectId AND pm.user_id = :userId) AND pm.id != :id)',
        {
          projectId: input.project_id,
          userId: input.user_id,
          id,
        }
      )
      .andWhere('pm.deleted_at IS NULL')
      .getOne();

    return findUser; 
  }

  private createPaginationQuery(
    query: ProjectMemberListQuery,
  ): SelectQueryBuilder<ProjectMembers> {
    const queryBuilder = this.repository
      .createQueryBuilder("pm")
      .select([
        "pm.id",
        "pm.project_id",
        "pm.user_id",
        "pm.person_in_charge",
        "pm.created_at",
        "pm.updated_at",
      ])
      .leftJoin(
        "pm.project",
        "p"
      )
      .leftJoin("pm.user", "u")
      .addSelect([
        "p.id",
        "p.name",
        "p.logo_url",
        "u.id",
        "u.name"
      ])
      .where("pm.deleted_at IS NULL");

    if (query.search) {
      queryBuilder.andWhere(
        "(LOWER(u.name) LIKE LOWER(:search) OR LOWER(p.name) LIKE LOWER(:search))",
        { search: `%${query.search}%` },
      );
    }

    return queryBuilder;
  }

  private async fetchPaginated(
    queryBuilder: SelectQueryBuilder<ProjectMembers>,
    query: ProjectMemberListQuery,
  ): Promise<{ data: ProjectMembers[]; meta: In_API_AttributMeta }> {
    const [data, totalItems] = await queryBuilder
      .orderBy(`pm.${query.sortBy}`, query.orderBy)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  findById(id: string): Promise<ProjectMembers | null> {
    return this.repository.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ["user",  "project"],
      select: {
        id: true,
        project: {
          id: true,
          name: true,
        },
        user: {
          id: true,
          name: true,
          nip: true,
          email: true,
        },
        person_in_charge: true,
        created_at: true,
        updated_at: true,
      },
    });
  }

  create(data: Partial<ProjectMembers>): ProjectMembers {
    return this.repository.create(data);
  }

  save(member: ProjectMembers): Promise<ProjectMembers> {
    return this.repository.save(member);
  }

  softDelete(member: ProjectMembers): Promise<ProjectMembers> {
    return this.repository.save(member);
  }
}
