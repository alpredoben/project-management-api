import { Milestone } from "../../database/entities/milestone.entity";
import { duplicateError, notFoundError } from "../../shared/utils/error.util";
import { projectService } from "../projects/service";
import { CreateMilestoneInput, MilestoneListQuery } from "./dto";
import { MilestoneRepository } from "./repository";

export class MilestoneService {
  private readonly repository: MilestoneRepository;

  constructor() {
    this.repository = new MilestoneRepository();
  }

  fetchPagination(query: MilestoneListQuery) {
    console.log("Query", query);
    return this.repository.fetchPagination(query);
  }

  async findById(id: string, complex: boolean = true): Promise<Milestone> {
    const milestone = await this.repository.findById(id, complex);
    if (!milestone) throw notFoundError("milestone");
    return milestone;
  }

  /** Title harus unik (case-insensitive) di antara milestone yang belum dihapus. */
  private async ensureTitleUnique(
    title: string,
    excludeId?: string,
  ): Promise<void> {
    if (await this.repository.existsByTitle(title, excludeId)) {
      throw duplicateError("title");
    }
  }

  async create(input: CreateMilestoneInput): Promise<Milestone> {
    const title = input.title.trim();
    await projectService.findById(input.project_id);
    await this.ensureTitleUnique(title);
    return this.repository.save(this.repository.create({ ...input, title }));
  }

  async update(id: string, input: Partial<Milestone>): Promise<Milestone> {
    const milestone = await this.findById(id);

    if (input.project_id !== undefined) {
      await projectService.findById(input.project_id);
      milestone.project_id = input.project_id;
    }
    if (input.title !== undefined) {
      const title = input.title.trim();
      await this.ensureTitleUnique(title, id);
      milestone.title = title;
    }
    if (input.description !== undefined) {
      milestone.description = input.description;
    }
    if (input.status !== undefined) milestone.status = input.status;
    if (input.updated_at !== undefined) milestone.updated_at = input.updated_at;
    if (input.updated_by !== undefined) milestone.updated_by = input.updated_by;

    await this.repository.save(milestone);
    return this.findById(milestone.id, false);
  }

  async delete(
    id: string,
    audit: Partial<Milestone>,
  ): Promise<{ id: string; title: string }> {
    const result = await this.findById(id, false);
    await this.repository.softDelete(Object.assign(result, audit));
    return { id: result.id, title: result.title };
  }
}

export const milestoneService = new MilestoneService();
