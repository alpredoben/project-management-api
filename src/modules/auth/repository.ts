import { IsNull, Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { WorkspaceMember } from '../../database/entities/workspace_members.entity';
import { ProjectMember } from '../../database/entities/project_members.entity';
import { OpenDataSource } from '../../database/data-source';

export class AuthRepository {
    private readonly users: Repository<User>;
    private readonly workspaceMembers: Repository<WorkspaceMember>;
    private readonly projectMembers: Repository<ProjectMember>;

    constructor() {
        this.users = OpenDataSource.getRepository(User);
        this.workspaceMembers = OpenDataSource.getRepository(WorkspaceMember);
        this.projectMembers = OpenDataSource.getRepository(ProjectMember);
    }

    // ------------------------------------------------------------------
    // Query user
    // Kolom password / token di entity User memakai `select: false`, jadi
    // find()/findOne() biasa TIDAK memuatnya. Gunakan addSelect secara eksplisit.
    // ------------------------------------------------------------------

    findByEmail(email: string): Promise<User | null> {
        return this.users.findOne({ where: { email, deleted_at: IsNull() } });
    }

    findById(id: string): Promise<User | null> {
        return this.users.findOne({ where: { id, deleted_at: IsNull() } });
    }

    /** Khusus login: ikut memuat kolom `password`. */
    findForLogin(email: string): Promise<User | null> {
        return this.users
            .createQueryBuilder('u')
            .addSelect('u.password')
            .where('u.email = :email', { email })
            .andWhere('u.deleted_at IS NULL')
            .getOne();
    }

    async findByEmailOrNip(email: string, nip: string): Promise<User | null> {
        return this.users.findOne({
            where: [
                { email, deleted_at: IsNull() },
                { nip, deleted_at: IsNull() },
            ],
            select: ['id'],
        });
    }

    create(data: Partial<User>): User {
        return this.users.create(data);
    }

    save(user: User): Promise<User> {
        return this.users.save(user);
    }

    // ------------------------------------------------------------------
    // Data untuk /auth/me
    // ------------------------------------------------------------------

    /** User + role GLOBAL (user_roles) + permission-nya. */
    findWithGlobalAccess(id: string): Promise<User | null> {
        return this.users.findOne({
            where: { id, deleted_at: IsNull() },
            relations: { roles: { permissions: true } },
        });
    }

    /** Keanggotaan workspace AKTIF (workspace belum dihapus) + role & jabatan. */
    findWorkspaceMemberships(userId: string): Promise<WorkspaceMember[]> {
        return this.workspaceMembers.find({
            where: {
                user_id: userId,
                deleted_at: IsNull(),
                workspace: { deleted_at: IsNull() },
            },
            relations: {
                workspace: true,
                position: true,
                role: { permissions: true },
            },
            order: { joined_at: 'ASC' },
        });
    }

    /** Keanggotaan project AKTIF (project belum dihapus) + role project. */
    findProjectMemberships(userId: string): Promise<ProjectMember[]> {
        return this.projectMembers.find({
            where: {
                user_id: userId,
                deleted_at: IsNull(),
                project: { deleted_at: IsNull() },
            },
            relations: {
                project: true,
                role: { permissions: true },
            },
        });
    }

    // ------------------------------------------------------------------
    // Sesi / token (semua lewat UPDATE langsung, tanpa save() seluruh entity)
    // ------------------------------------------------------------------

    async startSession(userId: string, refreshTokenHash: string, expiresAt: Date): Promise<void> {
        await this.users.update(
            { id: userId },
            {
                refresh_token: refreshTokenHash,
                refresh_token_expires_at: expiresAt,
                last_login_at: new Date(),
            },
        );
    }

    async revokeRefreshToken(userId: string): Promise<void> {
        await this.users.update(
            { id: userId },
            { refresh_token: null, refresh_token_expires_at: null },
        );
    }

    async setPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
        await this.users.update(
            { id: userId },
            {
                password_reset_token: tokenHash,
                password_reset_expires_at: expiresAt,
            },
        );
    }

    /** Ganti password + cabut refresh token (sesi lain ikut keluar). */
    async updatePassword(userId: string, passwordHash: string, updatedBy?: string): Promise<void> {
        await this.users.update(
            { id: userId, deleted_at: IsNull() },
            {
                password: passwordHash,
                password_reset_token: null,
                password_reset_expires_at: null,
                refresh_token: null,
                refresh_token_expires_at: null,
                updated_by: updatedBy,
            },
        );
    }

    async consumeEmailVerificationToken(tokenHash: string): Promise<boolean> {
        const result = await this.users
            .createQueryBuilder()
            .update(User)
            .set({
                is_email_verified: true,
                email_verification_token: null,
                email_verification_expires_at: null,
            })
            .where(
                `"email_verification_token" = :tokenHash
          AND "email_verification_expires_at" > CURRENT_TIMESTAMP
          AND "deleted_at" IS NULL`,
                { tokenHash },
            )
            .execute();
        return result.affected === 1;
    }

    async consumePasswordResetToken(tokenHash: string, passwordHash: string): Promise<boolean> {
        const result = await this.users
            .createQueryBuilder()
            .update(User)
            .set({
                password: passwordHash,
                password_reset_token: null,
                password_reset_expires_at: null,
                refresh_token: null,
                refresh_token_expires_at: null,
            })
            .where(
                `"password_reset_token" = :tokenHash
          AND "password_reset_expires_at" > CURRENT_TIMESTAMP
          AND "is_active" = TRUE
          AND "deleted_at" IS NULL`,
                { tokenHash },
            )
            .execute();
        return result.affected === 1;
    }

    async rotateRefreshToken(
        userId: string,
        currentTokenHash: string,
        nextTokenHash: string,
        nextTokenExpiresAt: Date,
    ): Promise<boolean> {
        const result = await this.users
            .createQueryBuilder()
            .update(User)
            .set({
                refresh_token: nextTokenHash,
                refresh_token_expires_at: nextTokenExpiresAt,
            })
            .where(
                `"id" = :userId
          AND "refresh_token" = :currentTokenHash
          AND "refresh_token_expires_at" > CURRENT_TIMESTAMP
          AND "is_active" = TRUE
          AND "is_email_verified" = TRUE
          AND "deleted_at" IS NULL`,
                { userId, currentTokenHash },
            )
            .execute();
        return result.affected === 1;
    }
}
