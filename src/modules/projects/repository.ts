import { IsNull, Repository } from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { Milestone } from "../../database/entities/milestone.entity";
import { Project } from "../../database/entities/project.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import { ProjectListQuery, ProjectMilestoneListQuery } from "./dto";

const MILESTONE_SORT_COLUMNS = {
  title: "milestone.title",
  status: "milestone.status",
  created_at: "milestone.created_at",
  updated_at: "milestone.updated_at",
} as const;

export class ProjectRepository {
  private readonly projects: Repository<Project>;
  private readonly milestones: Repository<Milestone>;

  constructor() {
    this.projects = OpenDataSource.getRepository(Project);
    this.milestones = OpenDataSource.getRepository(Milestone);
  }

  async fetchPagination(
    query: ProjectListQuery,
  ): Promise<{ data: Project[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.projects
      .createQueryBuilder("project")
      .select([
        "project.id",
        "project.workspace_id",
        "project.project_type_id",
        "project.project_status_id",
        "project.name",
        "project.key",
        "project.description",
        "project.start_date",
        "project.end_date",
        "project.created_at",
        "project.updated_at",
      ])
      .leftJoin("project.workspace", "workspace")
      .leftJoin("project.project_type", "projectType")
      .leftJoin("project.project_status", "projectStatus")
      .addSelect([
        "workspace.id",
        "workspace.name",
        "projectType.id",
        "projectType.name",
        "projectStatus.id",
        "projectStatus.name",
        "projectStatus.color_code",
      ])
      .where("project.deleted_at IS NULL");

    if (query.search && query.search != "") {
      queryBuilder.andWhere(
        "(LOWER(project.name) LIKE LOWER(:search) OR LOWER(project.key) LIKE LOWER(:search))",
        { search: `%${query.search}%` },
      );
    }

    if (query.project_type_id && query.project_type_id != "") {
      queryBuilder.andWhere("project.project_type_id = :projectTypeId", {
        projectTypeId: query.project_type_id,
      });
    }

    if (query.project_status_id && query.project_status_id != "") {
      queryBuilder.andWhere("project.project_status_id = :projectStatusId", {
        projectStatusId: query.project_status_id,
      });
    }

    if (query.workspace_id && query.workspace_id != "") {
      queryBuilder.andWhere("project.workspace_id = :workspaceId", {
        workspaceId: query.workspace_id,
      });
    }

    const [data, totalItems] = await queryBuilder
      .orderBy(`project.${query.sortBy}`, query.orderBy)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  async fetchMilestones(
    projectId: string,
    query: ProjectMilestoneListQuery,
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
      .where("project.id = :projectId AND project.deleted_at IS NULL", {
        projectId,
      });

    if (query.search) {
      queryBuilder.andWhere(
        "(LOWER(milestone.title) LIKE LOWER(:search) OR LOWER(milestone.status) LIKE LOWER(:search))",
        { search: `%${query.search}%` },
      );
    }

    const [data, totalItems] = await queryBuilder
      .orderBy(MILESTONE_SORT_COLUMNS[query.sortBy], query.orderBy)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  findById(id: string, complex: boolean = true): Promise<Project | null> {
    if (!complex) {
      return this.projects.findOne({
        where: { id, deleted_at: IsNull() },
        select: {
          id: true,
          name: true,
          description: true,
          project_status_id: true,
          project_type_id: true,
          start_date: true,
          end_date: true,
          created_at: true,
          updated_at: true,
        },
      });
    }

    return this.projects.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ["workspace", "project_status", "project_type"],
      select: {
        id: true,
        name: true,
        key: true,
        description: true,
        created_at: true,
        updated_at: true,
        start_date: true,
        end_date: true,
        workspace: {
          id: true,
          name: true,
        },
        project_status: {
          id: true,
          name: true,
          color_code: true,
          description: true,
        },
        project_type: {
          id: true,
          name: true,
          description: true,
        },
      },
    });
  }

  /**
   * Entity penuh tanpa relasi, khusus untuk proses update.
   * Kolom FK (workspace_id, project_type_id, project_status_id) ikut terambil
   * dan tidak ditimpa oleh objek relasi saat save().
   */
  findEntityById(id: string): Promise<Project | null> {
    return this.projects.findOne({ where: { id, deleted_at: IsNull() } });
  }

  /**
   * Cari proyek aktif dengan nama sama (case-insensitive)
   * yang ID-nya berbeda dari excludeId.
   */
  findByNameExcludingId(
    name: string,
    excludeId: string,
  ): Promise<Project | null> {
    return this.projects
      .createQueryBuilder("project")
      .select(["project.id"])
      .where("project.deleted_at IS NULL")
      .andWhere("LOWER(project.name) = LOWER(:name)", { name: name.trim() })
      .andWhere("project.id != :excludeId", { excludeId })
      .getOne();
  }

  create(data: Partial<Project>): Project {
    return this.projects.create(data);
  }

  save(project: Project): Promise<Project> {
    return this.projects.save(project);
  }

  softDelete(project: Project): Promise<Project> {
    return this.projects.save(project);
  }
}
