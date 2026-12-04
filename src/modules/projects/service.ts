import { Project } from "../../database/entities/project.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { HTTP_STATUS } from "../../shared/constants";
import { AppError, notFoundError } from "../../shared/utils/error.util";
import i18next from "i18next";
import { projectStatusService } from "../project-status/service";
import { projectTypeService } from "../project-types/service";
import { workspaceService } from "../workspaces/service";
import { ProjectListQuery, ProjectMilestoneListQuery, ProjectTaskListQuery } from "./dto";
import { ProjectRepository } from "./repository";
import { Milestone } from "../../database/entities/milestone.entity";
import { TaskRepository } from "../tasks/repository";

export class ProjectService {
  private readonly repository: ProjectRepository;
  private readonly  repoTask: TaskRepository;

  constructor() {
    this.repository = new ProjectRepository();
    this.repoTask = new TaskRepository();
  }

  fetchPagination(query: ProjectListQuery) {
    return this.repository.fetchPagination(query);
  }

  fetchTasksMilestonesPagination(query: ProjectTaskListQuery) {
    console.log('Query', query)
    return this.repoTask.fetchTasksMilestonesPagination(query);
  }

  async findById(id: string, complex: boolean = true): Promise<Project> {
    const project = await this.repository.findById(id, complex);
    if (!project) throw notFoundError("proyek");
    return project;
  }

  async fetchMilestones(
    id: string,
    query: ProjectMilestoneListQuery,
  ): Promise<{ data: Milestone[]; meta: In_API_AttributMeta }> {
    await this.findById(id);
    return this.repository.fetchMilestones(id, query);
  }

  async create(
    input: Partial<Project> & Pick<Project, "workspace_id" | "name" | "key">,
  ): Promise<Project> {
    await this.validateReferences(input);
    this.validateDateRange(input.start_date, input.end_date);
    return this.repository.save(this.repository.create(input));
  }

  async update(id: string, input: Partial<Project>): Promise<Project> {
    // 1. Muat entity penuh (tanpa relasi) agar kolom FK tidak tertimpa objek relasi
    const project = await this.repository.findEntityById(id);
    if (!project) throw notFoundError("proyek");

    // 2. Validasi referensi (workspace, status, type)
    await this.validateReferences(input);

    // 3. Validasi nama unik terhadap proyek lain (ID berbeda)
    if (input.name !== undefined) {
      await this.validateUniqueName(input.name, id);
    }

    // 4. Terapkan perubahan hanya untuk field yang dikirim
    if (input.workspace_id !== undefined)
      project.workspace_id = input.workspace_id;
    if (input.project_type_id !== undefined)
      project.project_type_id = input.project_type_id;
    if (input.project_status_id !== undefined)
      project.project_status_id = input.project_status_id;
    if (input.name !== undefined) project.name = input.name.trim();
    if (input.key !== undefined) project.key = input.key;
    if (input.description !== undefined)
      project.description = input.description;
    if (input.start_date !== undefined) project.start_date = input.start_date;
    if (input.end_date !== undefined) project.end_date = input.end_date;
    if (input.updated_by !== undefined) project.updated_by = input.updated_by;
    if (input.updated_at !== undefined) project.updated_at = input.updated_at;

    // 5. Validasi rentang tanggal memakai nilai akhir
    this.validateDateRange(project.start_date, project.end_date);

    // 6. Simpan entity utuh
    await this.repository.save(project);

    // 7. Ambil ulang dari database agar response berisi data terbaru
    return this.findById(id, false);
  }

  async changeStatus(
    id: string,
    statusId: string | null,
    audit: Partial<Project>,
  ): Promise<Project> {
    const project = await this.repository.findEntityById(id);
    if (!project) throw notFoundError("proyek");

    if (statusId !== null) await projectStatusService.findById(statusId);
    project.project_status_id = statusId;

    await this.repository.save({ ...project, ...audit });
    return this.findById(id, false);
  }

  async changeType(
    id: string,
    typeId: string | null,
    audit: Partial<Project>,
  ): Promise<Project> {
    const project = await this.repository.findEntityById(id);
    if (!project) throw notFoundError("proyek");

    if (typeId !== null) await projectTypeService.findById(typeId);
    project.project_type_id = typeId;

    await this.repository.save({ ...project, ...audit });
    return this.findById(id, false);
  }

  async delete(
    id: string,
    audit: Partial<Project>,
  ): Promise<{ id: string; name: string }> {
    const result = await this.findById(id);
    await this.repository.softDelete({ ...result, ...audit });
    return { id: result.id, name: result.name };
  }

  private async validateReferences(input: Partial<Project>): Promise<void> {
    if (input.workspace_id !== undefined) {
      await workspaceService.findById(input.workspace_id);
    }
    if (input.project_status_id) {
      await projectStatusService.findById(input.project_status_id);
    }
    if (input.project_type_id) {
      await projectTypeService.findById(input.project_type_id);
    }
  }

  private async validateUniqueName(
    name: string,
    excludeId: string,
  ): Promise<void> {
    const duplicate = await this.repository.findByNameExcludingId(
      name,
      excludeId,
    );
    if (duplicate) {
      throw new AppError(
        i18next.t("error.default.alreadyExists", {
          m: "name",
          defaultValue: "Nama proyek sudah digunakan oleh proyek lain",
        }),
        HTTP_STATUS.BAD_REQUEST,
      );
    }
  }

  private validateDateRange(
    startDate: string | null | undefined,
    endDate: string | null | undefined,
  ): void {
    if (startDate && endDate && endDate < startDate) {
      throw new AppError(
        i18next.t("error.default.afterOrEqual", {
          m: "end_date",
          target: "start_date",
        }),
        HTTP_STATUS.BAD_REQUEST,
      );
    }
  }
}

export const projectService = new ProjectService();
