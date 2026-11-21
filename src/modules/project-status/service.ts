import { ProjectStatus } from "../../database/entities/project_status.entity";
import { existsError, notFoundError } from "../../shared/utils/error.util";
import { ProjectStatusListQuery } from "./dto";
import { ProjectStatusRepository } from "./repository";

export class ProjectStatusService {
  private readonly repository: ProjectStatusRepository;

  constructor() {
    this.repository = new ProjectStatusRepository();
  }

  makeObject(result: ProjectStatus): Partial<ProjectStatus> {
    return {
      id: result.id,
      name: result.name,
      description: result.description,
      color_code: result.color_code,
      created_at: result.created_at,
      updated_at: result.updated_at,
    };
  }

  fetchPagination(query: ProjectStatusListQuery) {
    return this.repository.fetchPagination(query);
  }

  async findById(id: string): Promise<ProjectStatus> {
    const status = await this.repository.findById(id);
    if (!status) throw notFoundError("project status");
    return status;
  }

  async create(input: Partial<ProjectStatus>): Promise<Partial<ProjectStatus>> {
    if (
      input.name !== undefined &&
      (await this.repository.findByName(input.name))
    ) {
      throw existsError("project status");
    }

    try {
      const result = await this.repository.save(this.repository.create(input));
      return this.makeObject(result);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw existsError("project status");
      }
      throw error;
    }
  }

  async update(
    id: string,
    input: Partial<ProjectStatus>,
  ): Promise<Partial<ProjectStatus>> {
    const status = await this.findById(id);

    if (
      input.name !== undefined &&
      input.name !== status.name &&
      (await this.repository.findByName(input.name))
    ) {
      throw existsError("project status");
    }

    if (input.name !== undefined) status.name = input.name;
    if (input.color_code !== undefined) status.color_code = input.color_code;
    if (input.sequence_order !== undefined) {
      status.sequence_order = input.sequence_order;
    }

    try {
      const result = await this.repository.save({
        ...status,
        updated_at: input.updated_at ?? status.updated_at,
        updated_by: input.updated_by ?? status.updated_by,
      });

      return this.makeObject(result);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw existsError("project status");
      }
      throw error;
    }
  }

  async delete(
    id: string,
    audit: Partial<ProjectStatus>,
  ): Promise<{ id: string; name: string }> {
    try {
      const result = await this.findById(id);
      await this.repository.softDelete({ ...result, ...audit });
      return {
        id: result.id,
        name: result.name,
      };
    } catch (error) {
      throw error;
    }
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "driverError" in error &&
      typeof error.driverError === "object" &&
      error.driverError !== null &&
      "code" in error.driverError &&
      ["23505", "ER_DUP_ENTRY", 1062].includes(
        error.driverError.code as string | number,
      )
    );
  }
}

export const projectStatusService = new ProjectStatusService();
