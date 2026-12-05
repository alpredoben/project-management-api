import { createHash, randomBytes } from 'crypto';
import i18next from 'i18next';
import { In_AUTH_JwtPayload, In_AUTH_UserProfile } from '../../interfaces/auth.interface';
import { config } from '../../config';
import { HTTP_STATUS } from '../../shared/constants';
import { AppError } from '../../shared/utils/error.util';
import { PasswordUtil } from '../../shared/utils/password.util';
import { JwtService } from '../../pkg/jwt';
import { User } from '../../database/entities/user.entity';
import { SmtpMailPublisher } from '../../events/publisher/smtp-mail.publisher';
import { UserRepository } from '../user/repository';
import {
    AuthTokenResponse,
    ForgotPasswordDto,
    LoginDto,
    RegisterDto,
    ResetPasswordDto,
} from './dto';
import { AuthRepository } from './repository';
import { buildProfile } from './profile.mapper';

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const REMEMBER_ME_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // sama dengan "30d" di JwtService

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

const createToken = (): string => randomBytes(32).toString('hex');

const unauthorized = (): AppError =>
    new AppError('Email, kata sandi, atau token tidak valid.', HTTP_STATUS.UNAUTHORIZED);

const emailOrNipTaken = (): AppError =>
    new AppError('Email atau NIP sudah digunakan.', HTTP_STATUS.CONFLICT);

/** 23505 = unique_violation (PostgreSQL). Terjadi mis. saat race atau bentrok dengan data soft-deleted. */
const isUniqueViolation = (error: unknown): boolean => {
    const e = error as { code?: string; driverError?: { code?: string } } | null;
    return e?.code === '23505' || e?.driverError?.code === '23505';
};

/**
 * Hash palsu untuk login: dipakai saat email tidak ditemukan supaya waktu respons
 * sama dengan email yang ada (mencegah user enumeration lewat timing).
 */
let dummyHash: Promise<string> | null = null;
const getDummyHash = (): Promise<string> => {
    if (!dummyHash) {
        dummyHash = PasswordUtil.hashPassword(randomBytes(16).toString('hex'));
    }
    return dummyHash;
};

export class AuthService {
    private repository: AuthRepository;
    private userRepo: UserRepository;
    constructor() {
        this.repository = new AuthRepository();
        this.userRepo = new UserRepository();
    }

    async register(input: RegisterDto): Promise<void> {
        const email = input.email.trim().toLowerCase();
        const nip = input.nip.trim();
        if (await this.repository.findByEmailOrNip(email, nip)) {
            throw emailOrNipTaken();
        }

        const verificationToken = createToken();
        const user = this.repository.create({
            name: input.name.trim(),
            nip,
            email,
            password: await PasswordUtil.hashPassword(input.password),
            is_active: true,
            is_email_verified: false,
            email_verification_token: hashToken(verificationToken),
            email_verification_expires_at: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
        });

        try {
            await this.repository.save(user);
        } catch (error) {
            if (isUniqueViolation(error)) throw emailOrNipTaken();
            throw error;
        }

        await SmtpMailPublisher.publish({
            type: 'verify-email',
            data: {
                email: user.email,
                name: user.name,
                verificationToken,
            },
        });
    }

    async verifyEmail(token: string): Promise<void> {
        if (!(await this.repository.consumeEmailVerificationToken(hashToken(token)))) {
            throw new AppError(
                'Token verifikasi tidak valid atau kedaluwarsa.',
                HTTP_STATUS.BAD_REQUEST,
            );
        }
    }

    async login(input: LoginDto): Promise<AuthTokenResponse> {
        const user = await this.repository.findForLogin(input.email.trim().toLowerCase());

        // Verifikasi password SELALU dijalankan (hash palsu bila user tidak ada).
        const passwordValid = await PasswordUtil.verifyPassword(
            input.password,
            user?.password ?? (await getDummyHash()),
        );

        if (!user || !passwordValid || !user.is_active) {
            throw unauthorized();
        }

        // Dicek setelah password benar, jadi tidak membocorkan keberadaan akun
        // dan FE bisa menampilkan layar "verifikasi email".
        if (!user.is_email_verified) {
            throw new AppError(
                i18next.t('error.auth.email_not_verified', {
                    defaultValue:
                        'Email belum diverifikasi. Periksa email Anda untuk tautan verifikasi.',
                }),
                HTTP_STATUS.FORBIDDEN,
            );
        }

        return this.startSession(user, input.remember_password === true);
    }

    async forgotPassword(input: ForgotPasswordDto): Promise<void> {
        const user = await this.repository.findByEmail(input.email.trim().toLowerCase());
        if (!user || !user.is_active) {
            return;
        }

        const resetToken = createToken();
        await this.repository.setPasswordResetToken(
            user.id,
            hashToken(resetToken),
            new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        );

        // Kegagalan kirim email tidak boleh mengubah respons (kalau berbeda,
        // penyerang bisa membedakan email terdaftar vs tidak).
        try {
            await SmtpMailPublisher.publish({
                type: 'reset-password',
                data: {
                    name: user.name,
                    email: user.email,
                    resetToken,
                },
            });
        } catch (error) {
            console.error('[auth] Gagal mengirim email reset kata sandi', error); // ganti dengan logger aplikasi
        }
    }

    async resetPassword(input: ResetPasswordDto, token: string): Promise<void> {
        const passwordHash = await PasswordUtil.hashPassword(input.new_password);
        if (!(await this.repository.consumePasswordResetToken(hashToken(token), passwordHash))) {
            throw new AppError(
                'Token reset kata sandi tidak valid atau kedaluwarsa.',
                HTTP_STATUS.BAD_REQUEST,
            );
        }
    }

    async refreshToken(token: string): Promise<AuthTokenResponse> {
        let payload: In_AUTH_JwtPayload;
        try {
            payload = JwtService.verifyToken(token, 'refresh');
        } catch {
            throw unauthorized();
        }

        const user = await this.repository.findById(payload.id);
        if (!user || !user.is_active || !user.is_email_verified) {
            throw unauthorized();
        }

        // Kecocokan hash, masa berlaku, dan status user diperiksa ATOMIK di dalam
        // UPDATE (rotateRefreshToken), jadi tidak perlu membaca kolom refresh_token.
        const pair = this.generateTokenPair(user, payload.remember_me === true);
        const rotated = await this.repository.rotateRefreshToken(
            user.id,
            hashToken(token),
            hashToken(pair.tokens.refresh_token),
            pair.refreshTokenExpiresAt,
        );
        if (!rotated) {
            throw unauthorized();
        }
        return pair.tokens;
    }

    async logout(userId: string): Promise<void> {
        await this.repository.revokeRefreshToken(userId);
    }

    /**
     * Profil lengkap untuk state management FE:
     * identitas + role/permission GLOBAL + workspace aktif (jabatan, role workspace)
     * + project aktif per workspace (person_in_charge, role project).
     */
    async getProfile(userId: string): Promise<In_AUTH_UserProfile> {
        const [user, workspaceMembers, projectMembers] = await Promise.all([
            this.repository.findWithGlobalAccess(userId),
            this.repository.findWorkspaceMemberships(userId),
            this.repository.findProjectMemberships(userId),
        ]);

        if (!user || !user.is_active) {
            throw unauthorized();
        }

        return buildProfile(user, workspaceMembers, projectMembers);
    }

    async changePasswordManually(
        id: string,
        oldPassword: string,
        newPassword: string,
        audit: { updated_by?: string },
    ): Promise<void> {
        const user = await this.userRepo.findForPassword(id);
        if (!user || !(await PasswordUtil.verifyPassword(oldPassword, user.password))) {
            throw new AppError(
                i18next.t('error.user.invalid_old_password'),
                HTTP_STATUS.BAD_REQUEST,
            );
        }

        if (oldPassword === newPassword) {
            throw new AppError(
                i18next.t('error.user.same_password', {
                    defaultValue: 'Kata sandi baru tidak boleh sama dengan kata sandi lama.',
                }),
                HTTP_STATUS.BAD_REQUEST,
            );
        }

        // Sekaligus mencabut refresh token: sesi lain harus login ulang.
        await this.repository.updatePassword(
            id,
            await PasswordUtil.hashPassword(newPassword),
            audit.updated_by,
        );
    }

    // ------------------------------------------------------------------
    // Helper token
    // ------------------------------------------------------------------

    private async startSession(user: User, rememberMe: boolean): Promise<AuthTokenResponse> {
        const pair = this.generateTokenPair(user, rememberMe);
        await this.repository.startSession(
            user.id,
            hashToken(pair.tokens.refresh_token),
            pair.refreshTokenExpiresAt,
        );
        return pair.tokens;
    }

    private generateTokenPair(
        user: User,
        rememberMe: boolean,
    ): { tokens: AuthTokenResponse; refreshTokenExpiresAt: Date } {
        const payload = {
            id: user.id,
            email: user.email,
            name: user.name,
        };
        const accessToken = JwtService.generateAccessToken(payload, rememberMe);
        const refreshToken = JwtService.generateRefreshToken(payload, rememberMe);

        const refreshTtlMs = rememberMe
            ? REMEMBER_ME_REFRESH_TTL_MS
            : config.pkg.jwt.refreshTtl * 60 * 1000;

        return {
            tokens: {
                token_type: 'Bearer',
                access_token: accessToken,
                refresh_token: refreshToken,
            },
            refreshTokenExpiresAt: new Date(Date.now() + refreshTtlMs),
        };
    }
}

export const authService = new AuthService();
