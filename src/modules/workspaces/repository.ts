import { Repository } from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { Workspace } from "../../database/entities/workspace.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import { In_WorkspaceRow, WorkspaceListQuery } from "./dto";


export class WorkspaceRepository {
  private readonly workspaces: Repository<Workspace>;

  constructor() {
    this.workspaces = OpenDataSource.getRepository(Workspace);
  }

  async fetchPagination(
    query: WorkspaceListQuery,
  ): Promise<{ data: Record<string, any>[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.workspaces
      .createQueryBuilder("workspace")
      .select("workspace.id", "id")
      .addSelect("workspace.name", "name")
      .addSelect("workspace.slug", "slug")
      .addSelect("workspace.logo_url", "logo_url")
      .addSelect("workspace.created_at", "created_at")
      .addSelect("workspace.updated_at", "updated_at")
      .leftJoin(
        (subQuery) =>
          subQuery
            .select("workspace_id", "workspace_id")
            .addSelect("COUNT(user_id)", "member_count")
            .from("workspace_members", "workspace_members")
            .where("deleted_at IS NULL")
            .groupBy("workspace_id"),
        "wm",
        "wm.workspace_id = workspace.id",
      )
      .addSelect("COALESCE(wm.member_count, 0)", "member_count")
      .where("workspace.deleted_at IS NULL");

    if (query.search) {
      queryBuilder.andWhere(
        `(
          LOWER(workspace.name) LIKE LOWER(:search)
          OR LOWER(workspace.slug) LIKE LOWER(:search)
        )`,
        { search: `%${query.search}%` },
      );
    }

    const [rows, totalItems] = await Promise.all([
      queryBuilder
      .orderBy(
        query.sortBy === "member_count"
          ? "COALESCE(wm.member_count, 0)"
          : `workspace.${query.sortBy}`,
        query.orderBy,
      )
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getRawMany<In_WorkspaceRow>(),
      queryBuilder.clone().getCount(),
    ]);

    const data = rows.map((row) => ({
      ...row,
      member_count: Number(row.member_count),
    }));

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  findById(id: string): Promise<Workspace | null> {
    return this.workspaces.findOne({ where: { id } });
  }

  findBySlug(slug: string): Promise<Workspace | null> {
    return this.workspaces.findOne({
      where: { slug },
      select: ["id"],
    });
  }

  create(data: Partial<Workspace>): Workspace {
    return this.workspaces.create(data);
  }

  save(workspace: Workspace): Promise<Workspace> {
    return this.workspaces.save(workspace);
  }

  softDelete(workspace: Workspace): Promise<Workspace> {
    return this.workspaces.save(workspace);
  }
}
