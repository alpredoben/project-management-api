import { Permission } from '../database/entities/permission.entity';
import { Role, RoleScope } from '../database/entities/role.entity';

export type In_AUTH_TokenType = 'access' | 'refresh';

export interface In_AUTH_Permission extends Pick<Permission, 'id' | 'name' | 'module'> {}

export interface In_AUTH_Role extends Pick<Role, 'id' | 'name' | 'slug'> {
    scope: RoleScope;
    permissions: In_AUTH_Permission[];
}

export interface In_AUTH_JwtPayload {
    id: string;
    email: string;
    name?: string | null;
    token_type: In_AUTH_TokenType;
    remember_me?: boolean;
}

export interface In_AUTH_UserProfile {
    id: string;
    name: string;
    email: string;
    nip: string | null;
    phone_number: string | null;
    avatar_url: string | null;
    is_active: boolean;
    is_email_verified: boolean;
    is_authenticated: boolean;
    last_login_at: Date | string | null;
    roles: In_AUTH_Role[];
    permissions: In_AUTH_Permission[];
    permission_names: string[];
    [key: string]: any;
}

export interface In_AUTH_SignInResponse {
    token_type: 'Bearer';
    access_token: string;
    refresh_token: string;
}

export interface In_AUTH_RefreshTokenResponse {
    token_type: 'Bearer';
    access_token: string;
    refresh_token: string;
}

export interface In_AUTH_Position {
    id: string;
    name: string;
    slug: string;
}

/** Keanggotaan aktif user pada sebuah project (hak akses level project). */
export interface In_AUTH_ProjectAccess {
    id: string;
    workspace_id: string;
    name: string;
    key: string;
    person_in_charge: boolean;
    /** Role ber-scope 'project'; null = member biasa. */
    role: In_AUTH_Role | null;
}

/** Keanggotaan aktif user pada sebuah workspace (hak akses level workspace). */
export interface In_AUTH_WorkspaceAccess {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    joined_at: Date;
    position: In_AUTH_Position | null;
    /** Role ber-scope 'workspace'; null = member biasa. */
    role: In_AUTH_Role | null;
    /** Hanya project yang user-nya member aktif di dalam workspace ini. */
    projects: In_AUTH_ProjectAccess[];
}
