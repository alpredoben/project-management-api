import { IsNull } from "typeorm";
import { existsError, notFoundError } from "../../shared/utils/error.util";
import { ProjectMemberListQuery } from "./dto";
import { ProjectMemberRepository } from "./repository";
import { ProjectMembers } from "../../database/entities/project_members.entity";

export class ProjectMemberService {
  private readonly repository: ProjectMemberRepository;

  constructor() {
    this.repository = new ProjectMemberRepository();
  }

  fetchPagination(query: ProjectMemberListQuery) {
    return this.repository.fetchPagination(query);
  }

  async findById(id: string): Promise<ProjectMembers> {
    const member = await this.repository.findById(id);
    if (!member) throw notFoundError("project members");
    return member;
  }

  async create(input: Partial<ProjectMembers>): Promise<ProjectMembers> {
    const existUser = await this.repository.existUser({
      project_id: input.project_id,
      user_id: input.user_id,
      deleted_at: IsNull(),
    });

    if (existUser && existUser != null) {
      throw existsError("project member");
    }

    return await this.repository.save(this.repository.create(input));
  }

  async update(
    id: string,
    input: Partial<ProjectMembers>,
  ): Promise<ProjectMembers> {
    const current = await this.findById(id);
    const projectId = input.project_id ?? current.project?.id;
    const userId = input.user_id ?? current.user?.id;

    const duplicate = await this.repository.existOnUpdateUser(id, {
      project_id: projectId,
      user_id: userId,
    });

    if (duplicate) {
      throw existsError("Project member");
    }

    const payload = this.repository.create({
      id,
      project_id: projectId,
      user_id: userId,
      updated_at: input.updated_at ?? current.updated_at,
      updated_by: input.updated_by ?? current.updated_by,
    });

    return await this.repository.save(payload);
  }

  async delete(
    id: string,
    audit: Partial<ProjectMembers>,
  ): Promise<{ id: string }> {
    try {
      const member = await this.findById(id);
      await this.repository.softDelete({ ...member, ...audit });
      return { id: member.id };
    } catch (error) {
      throw error;
    }
  }
}

export const projectMemberService = new  ProjectMemberService();
