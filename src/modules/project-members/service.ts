import { QueryFailedError } from 'typeorm';
import { existsError, notFoundError } from '../../shared/utils/error.util';
import { ProjectMemberListQuery } from './dto';
import { ProjectMemberRepository } from './repository';
import { ProjectMember } from '../../database/entities/project_members.entity';
import { RoleRepository } from '../roles/repository';

type PicPayload = {
    membersIds?: string[];
    updated_at?: Date;
    updated_by?: string;
};

export class ProjectMemberService {
    private readonly repository: ProjectMemberRepository;
    private readonly roleRepository: RoleRepository;

    constructor() {
        this.repository = new ProjectMemberRepository();
        this.roleRepository = new RoleRepository();
    }

    fetchPagination(query: ProjectMemberListQuery) {
        return this.repository.fetchPagination(query);
    }

    async findById(id: string): Promise<ProjectMember> {
        const member = await this.repository.findById(id);
        if (!member) throw notFoundError('project members');
        return member;
    }

    /** Role harus ada dan ber-scope 'project'. null/undefined = member biasa. */
    private async assertProjectRole(roleId?: string | null): Promise<void> {
        if (roleId === undefined || roleId === null) return;
        const role = await this.roleRepository.findById(roleId);
        if (!role || role.scope !== 'project') throw notFoundError('role');
    }

    /** Terjemahkan error DB (race condition / FK) menjadi error domain. */
    private translateDbError(error: unknown): never {
        if (error instanceof QueryFailedError) {
            const driver = error.driverError as { code?: string; constraint?: string } | undefined;
            const code = driver?.code;
            const constraint = driver?.constraint ?? '';

            if (code === '23505' && (!constraint || constraint === 'uq_project_members_active')) {
                throw existsError('project member');
            }
            if (code === '23503') {
                if (constraint.includes('role_id')) throw notFoundError('role');
                if (constraint.includes('project_id')) throw notFoundError('project');
                if (constraint.includes('user_id')) throw notFoundError('user');
            }
        }
        throw error;
    }

    async create(input: Partial<ProjectMember>): Promise<ProjectMember> {
        const { project_id, user_id } = input;
        if (!project_id || !user_id) throw notFoundError('project or user');

        await this.assertProjectRole(input.role_id);

        if (await this.repository.existUser(project_id, user_id)) {
            throw existsError('project member');
        }

        try {
            return await this.repository.save(this.repository.create(input));
        } catch (error) {
            this.translateDbError(error);
        }
    }

    async setPersonInCharge(
        projectId: string,
        payload: PicPayload,
    ): Promise<{ success: true; record: ProjectMember[] }> {
        const { membersIds, updated_at, updated_by } = payload;
        const userIds = [...new Set(membersIds ?? [])];

        if (userIds.length === 0) throw notFoundError('project members');

        const members = await this.repository.findCurrentMembers(projectId, userIds);

        // semua user yang diminta harus member aktif di project ini
        if (members.length !== userIds.length) throw notFoundError('project members');

        await this.repository.setPersonInCharge(projectId, userIds, { updated_at, updated_by });

        return {
            success: true,
            record: members.map((m) => ({ ...m, person_in_charge: true })) as ProjectMember[],
        };
    }

    async update(id: string, input: Partial<ProjectMember>): Promise<ProjectMember> {
        const current = await this.findById(id);

        const projectId = input.project_id ?? current.project_id;
        const userId = input.user_id ?? current.user_id;
        const projectChanged = projectId !== current.project_id;
        const userChanged = userId !== current.user_id;

        if (input.role_id !== undefined) await this.assertProjectRole(input.role_id);

        if (
            (projectChanged || userChanged) &&
            (await this.repository.existOnUpdateUser(id, projectId, userId))
        ) {
            throw existsError('project member');
        }

        const patch: Partial<ProjectMember> = {
            updated_at: input.updated_at,
            updated_by: input.updated_by,
        };
        if (projectChanged) {
            patch.project_id = projectId;
            // PIC berlaku per project, jadi di-reset saat pindah project
            patch.person_in_charge = false;
        }
        if (userChanged) patch.user_id = userId;
        if (input.role_id !== undefined) patch.role_id = input.role_id;

        try {
            await this.repository.update(id, patch);
        } catch (error) {
            this.translateDbError(error);
        }

        return this.findById(id);
    }

    async delete(id: string, audit: Partial<ProjectMember>): Promise<{ id: string }> {
        const member = await this.findById(id);
        await this.repository.softDelete(member.id, audit);
        return { id: member.id };
    }
}

export const projectMemberService = new ProjectMemberService();
