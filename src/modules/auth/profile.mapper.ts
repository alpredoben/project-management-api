import { Permission } from '../../database/entities/permission.entity';
import { ProjectMember } from '../../database/entities/project_members.entity';
import { Role, RoleScope } from '../../database/entities/role.entity';
import { User } from '../../database/entities/user.entity';
import { WorkspaceMember } from '../../database/entities/workspace_members.entity';
import {
    In_AUTH_Permission,
    In_AUTH_ProjectAccess,
    In_AUTH_Role,
    In_AUTH_UserProfile,
    In_AUTH_WorkspaceAccess,
} from '../../interfaces/auth.interface';

const byName = <T extends { name: string }>(a: T, b: T): number => a.name.localeCompare(b.name);

const toPermission = (permission: Permission): In_AUTH_Permission => ({
    id: permission.id,
    name: permission.name,
    module: permission.module,
});

const toRole = (role: Role): In_AUTH_Role => ({
    id: role.id,
    name: role.name,
    slug: role.slug,
    scope: role.scope,
    permissions: (role.permissions ?? []).map(toPermission).sort(byName),
});

/**
 * Database tidak memaksa kesesuaian role.scope dengan tempat role dipakai.
 * Role yang scope-nya tidak cocok TIDAK dipakai, supaya tidak memberi
 * permission yang tidak semestinya (mis. role 'global' terpasang di project).
 */
const toScopedRole = (role: Role | null | undefined, expected: RoleScope): In_AUTH_Role | null =>
    role && role.scope === expected ? toRole(role) : null;

export const buildProfile = (
    user: User,
    workspaceMembers: WorkspaceMember[],
    projectMembers: ProjectMember[],
): In_AUTH_UserProfile => {
    // --- Role & permission GLOBAL ---
    const roles = (user.roles ?? [])
        .filter((role) => role.scope === 'global')
        .map(toRole)
        .sort(byName);

    const permissions = [
        ...new Map(
            roles.flatMap((role) =>
                role.permissions.map((permission) => [permission.id, permission] as const),
            ),
        ).values(),
    ].sort(byName);

    // --- Project dikelompokkan per workspace ---
    const projectsByWorkspace = new Map<string, In_AUTH_ProjectAccess[]>();
    for (const membership of projectMembers) {
        const project = membership.project;
        if (!project) continue;

        const list = projectsByWorkspace.get(project.workspace_id) ?? [];
        list.push({
            id: project.id,
            workspace_id: project.workspace_id,
            name: project.name,
            key: project.key,
            person_in_charge: membership.person_in_charge === true,
            role: toScopedRole(membership.role, 'project'),
        });
        projectsByWorkspace.set(project.workspace_id, list);
    }

    // --- Workspace aktif ---
    const workspaces: In_AUTH_WorkspaceAccess[] = workspaceMembers
        .filter((membership) => membership.workspace)
        .map((membership) => ({
            id: membership.workspace.id,
            name: membership.workspace.name,
            slug: membership.workspace.slug,
            logo_url: membership.workspace.logo_url ?? null,
            joined_at: membership.joined_at,
            position: membership.position
                ? {
                      id: membership.position.id,
                      name: membership.position.name,
                      slug: membership.position.slug,
                  }
                : null,
            role: toScopedRole(membership.role, 'workspace'),
            projects: (projectsByWorkspace.get(membership.workspace_id) ?? []).sort(byName),
        }));

    return {
        id: user.id,
        name: user.name,
        nip: user.nip,
        email: user.email,
        phone_number: user.phone_number,
        avatar_url: user.avatar_url,
        is_active: user.is_active,
        is_email_verified: user.is_email_verified,
        is_login: true,
        is_authenticated: true,
        last_login_at: user.last_login_at,
        roles,
        permissions,
        permission_names: permissions.map((permission) => permission.name),
        workspaces,
    };
};
