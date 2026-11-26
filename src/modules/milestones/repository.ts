import { IsNull, Repository } from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { Milestone } from "../../database/entities/milestone.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import { MilestoneListQuery } from "./dto";

const SORT_COLUMNS = {
  project_id: "milestone.project_id",
  title: "milestone.title",
  status: "milestone.status",
  created_at: "milestone.created_at",
  updated_at: "milestone.updated_at",
} as const;

/** Escape karakter wildcard LIKE (`%`, `_`) dan backslash agar dicari apa adanya. */
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export class MilestoneRepository {
  private readonly milestones: Repository<Milestone>;

  constructor() {
    this.milestones = OpenDataSource.getRepository(Milestone);
  }

  async fetchPagination(
    query: MilestoneListQuery,
  ): Promise<{ data: Milestone[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.milestones
      .createQueryBuilder("milestone")
      .select([
        "milestone.id",
        "milestone.project_id",
        "milestone.title",
        "milestone.description",
        "milestone.status",
        "milestone.created_at",
        "milestone.updated_at",
      ])
      .leftJoin("milestone.project", "project")
      .addSelect([
        "project.id",
        "project.name",
        "project.description",
        "project.start_date",
        "project.end_date",
      ])
      .where("milestone.deleted_at IS NULL");

    if (query.search) {
      queryBuilder.andWhere(
        `(
          LOWER(milestone.title) LIKE LOWER(:search)
          OR LOWER(milestone.status) LIKE LOWER(:search)
          OR LOWER(project.name) LIKE LOWER(:search)
          OR LOWER(project.key) LIKE LOWER(:search)
        )`,
        { search: `%${escapeLike(query.search)}%` },
      );
    }

    if (query.project_id && query.project_id != "") {
      queryBuilder.andWhere("milestone.project_id = :projectId", {
        projectId: query.project_id,
      });
    }

    if (query.status) {
      queryBuilder.andWhere("milestone.status ILIKE :status", {
        status: `%${escapeLike(query.status.trim())}%`,
      });
    }

    const sqlQueryBuilder = queryBuilder
      .orderBy(SORT_COLUMNS[query.sortBy], query.orderBy)
      // pembeda tambahan agar urutan stabil antar halaman
      .addOrderBy("milestone.id", "ASC")
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    console.log(`To SQL Query : ${sqlQueryBuilder.getSql()}`);

    const [data, totalItems] = await sqlQueryBuilder.getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  findById(id: string, complex: boolean = true): Promise<Milestone | null> {
    const selectField = {
      id: true,
      title: true,
      description: true,
      project_id: true,
      created_at: true,
      updated_at: true,
    };

    if (!complex) {
      return this.milestones.findOne({
        where: { id, deleted_at: IsNull() },
        select: selectField,
      });
    }

    return this.milestones.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ["project"],
      select: {
        ...selectField,
        project: {
          id: true,
          name: true,
          description: true,
        },
      },
    });
  }

  /**
   * Cek apakah sudah ada milestone aktif (belum dihapus) dengan title yang sama
   * (case-insensitive). `excludeId` dipakai saat update agar milestone itu
   * sendiri tidak dianggap duplikat.
   */
  async existsByTitle(title: string, excludeId?: string): Promise<boolean> {
    const queryBuilder = this.milestones
      .createQueryBuilder("milestone")
      .where("milestone.deleted_at IS NULL")
      .andWhere("LOWER(milestone.title) = LOWER(:title)", { title });

    if (excludeId) {
      queryBuilder.andWhere("milestone.id != :excludeId", { excludeId });
    }

    return (await queryBuilder.getCount()) > 0;
  }

  create(data: Partial<Milestone>): Milestone {
    return this.milestones.create(data);
  }

  save(milestone: Milestone): Promise<Milestone> {
    return this.milestones.save(milestone);
  }

  softDelete(milestone: Milestone): Promise<Milestone> {
    return this.milestones.save(milestone);
  }
}
