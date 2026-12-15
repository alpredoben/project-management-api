import { randomUUID } from 'crypto';
import { User } from '../../database/entities/user.entity';
import { In_DTO_UploadFileProperties } from '../../interfaces/dto.interface';
import { HTTP_STATUS } from '../../shared/constants';
import { AppError, existsError, notFoundError } from '../../shared/utils/error.util';
import { PasswordUtil } from '../../shared/utils/password.util';
import { UploadFilePublisher } from '../../events/publisher/upload-file.publisher';
import { UserListQuery, CreateUserInput } from './dto';
import { UserRepository } from './repository';
import i18next from 'i18next';

type AvatarFile = {
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
};

export class UserService {
    private readonly repository: UserRepository;

    constructor() {
        this.repository = new UserRepository();
    }

    fetchPagination(query: UserListQuery) {
        return this.repository.fetchPagination(query);
    }

    async findById(id: string): Promise<User> {
        const user = await this.repository.findById(id);
        if (!user) throw notFoundError('user');
        return user;
    }

    async create(input: CreateUserInput): Promise<User> {
        const email = input.email.trim().toLowerCase();
        const nip = input.nip.trim();
        if (await this.repository.findConflict(email, nip)) {
            throw existsError('email atau NIP');
        }

        try {
            const user = await this.repository.save(
                this.repository.create({
                    name: input.name.trim(),
                    nip,
                    email,
                    password: await PasswordUtil.hashPassword(input.password),
                    phone_number: input.phone_number ?? null,
                    is_active: true,
                    is_email_verified: true,
                    ...inputAudit(input),
                }),
            );
            return this.findById(user.id);
        } catch (error) {
            if (this.isUniqueConstraintError(error)) {
                throw existsError('email atau NIP');
            }
            throw error;
        }
    }

    async update(id: string, input: Partial<User>): Promise<User> {
        const user = await this.findById(id);
        const email = input.email?.trim().toLowerCase();
        const nip = input.nip?.trim();

        if (
            (email !== undefined || nip !== undefined) &&
            (await this.repository.findConflict(email, nip, id))
        ) {
            throw existsError('email atau NIP');
        }

        if (input.name !== undefined) user.name = input.name.trim();
        if (email !== undefined) user.email = email;
        if (nip !== undefined) user.nip = nip;
        if (input.phone_number !== undefined) {
            user.phone_number = input.phone_number;
        }
        if (input.password !== undefined) {
            user.password = await PasswordUtil.hashPassword(input.password);
        }

        try {
            const updatedUser = await this.repository.save({
                ...user,
                updated_at: input.updated_at ?? user.updated_at,
                updated_by: input.updated_by ?? user.updated_by,
            });
            return this.findById(updatedUser.id);
        } catch (error) {
            if (this.isUniqueConstraintError(error)) {
                throw existsError('email atau NIP');
            }
            throw error;
        }
    }

    async delete(id: string, audit: Partial<User>): Promise<void> {
        const user = await this.findById(id);
        user.is_active = false;
        await this.repository.save({ ...user, ...audit });
    }

    async setRoles(id: string, roleIds: string[], audit: Partial<User>): Promise<User> {
        const user = await this.findById(id);
        const roles = await this.repository.findRolesByIds(roleIds);
        if (roles.length !== roleIds.length) throw notFoundError('role');
        user.roles = roles;
        const updatedUser = await this.repository.save({
            ...user,
            ...audit,
        });
        return this.findById(updatedUser.id);
    }

    async updateAccount(
        id: string,
        input: { name?: string; nip?: string; phone?: string | null },
        audit: Partial<User> = {},
    ): Promise<User> {
        return this.update(id, {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.nip !== undefined ? { nip: input.nip } : {}),
            ...(input.phone !== undefined ? { phone_number: input.phone } : {}),
            ...audit,
        });
    }

    async queueAvatarUpload(
        id: string,
        file: AvatarFile,
        audit: Partial<User> = {},
    ): Promise<{ queued: true }> {
        await this.findById(id);
        const extension = file.originalname.split('.').pop()?.toLowerCase();
        if (!extension || !['jpg', 'jpeg', 'png'].includes(extension)) {
            throw new AppError(
                i18next.t('error.user.invalid_avatar_format'),
                HTTP_STATUS.BAD_REQUEST,
            );
        }

        const payload: In_DTO_UploadFileProperties = {
            label: 'user-avatar',
            data: {
                user_id: id,
                object_name: `users/${id}/avatars/${randomUUID()}.${extension}`,
                file_name: file.originalname,
                file_type: file.mimetype,
                file_size: file.size,
                content_base64: file.buffer.toString('base64'),
                uploaded_by_id: audit.updated_by ?? undefined,
            },
        };

        await UploadFilePublisher.publish(payload);
        return { queued: true };
    }

    private isUniqueConstraintError(error: unknown): boolean {
        return (
            typeof error === 'object' &&
            error !== null &&
            'driverError' in error &&
            typeof error.driverError === 'object' &&
            error.driverError !== null &&
            'code' in error.driverError &&
            ['23505', 'ER_DUP_ENTRY', 1062].includes(error.driverError.code as string | number)
        );
    }
}

const inputAudit = (input: Partial<User>): Partial<User> => ({
    created_at: input.created_at,
    created_by: input.created_by,
    updated_at: input.updated_at,
    updated_by: input.updated_by,
});

export const userService = new UserService();
