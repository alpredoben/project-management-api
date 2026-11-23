import { IsNull } from "typeorm";
import { WorkspaceMember } from "../../database/entities/workspace_members.entity";
import { existsError, notFoundError } from "../../shared/utils/error.util";
import { WorkspaceMemberListQuery } from "./dto";
import { WorkspaceMemberRepository } from "./repository";

export class WorkspaceMemberService {
  private readonly repository: WorkspaceMemberRepository;

  constructor() {
    this.repository = new WorkspaceMemberRepository();
  }

  fetchPagination(query: WorkspaceMemberListQuery) {
    return this.repository.fetchPagination(query);
  }

  async findById(id: string): Promise<WorkspaceMember> {
    const member = await this.repository.findById(id);
    if (!member) throw notFoundError("anggota workspace");
    return member;
  }

  async create(input: Partial<WorkspaceMember>): Promise<WorkspaceMember> {
    const existUser = await this.repository.existUser({
      workspace_id: input.workspace_id,
      user_id: input.user_id,
      deleted_at: IsNull(),
    });

    if (existUser && existUser != null) {
      throw existsError("workspace member");
    }

    return await this.repository.save(this.repository.create(input));
  }

  async update(
    id: string,
    input: Partial<WorkspaceMember>,
  ): Promise<WorkspaceMember> {
    const current = await this.findById(id);

    // Nilai akhir: pakai input jika dikirim, jika tidak pakai nilai lama
    const workspaceId = input.workspace_id ?? current.workspace?.id;
    const userId = input.user_id ?? current.user?.id;

    // Cek duplikat (workspace + user yang sama, selain record ini)
    const duplicate = await this.repository.existOnUpdateUser(id, {
      workspace_id: workspaceId,
      user_id: userId,
    });

    if (duplicate) {
      throw existsError("Workspace member");
    }

    // Simpan hanya kolom (tanpa objek relasi) supaya FK tidak tertimpa
    const payload = this.repository.create({
      id,
      workspace_id: workspaceId,
      user_id: userId,
      position_id:
        input.position_id !== undefined
          ? input.position_id
          : (current.position?.id ?? null),
      updated_at: input.updated_at ?? current.updated_at,
      updated_by: input.updated_by ?? current.updated_by,
    });

    return await this.repository.save(payload);

    // Kembalikan data terbaru lengkap dengan relasinya
    // return this.findById(id);
  }

  async delete(
    id: string,
    audit: Partial<WorkspaceMember>,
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

export const workspaceMemberService = new WorkspaceMemberService();
