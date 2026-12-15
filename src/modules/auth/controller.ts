import { NextFunction, Request, RequestHandler, Response } from 'express';
import { HTTP_STATUS } from '../../shared/constants';
import { ResponseAPI } from '../../shared/utils/response-api.util';
import {
    convertToString,
    getStringMessage,
    makeBaseAudit,
    makeSuccessMessage,
} from '../../shared/utils/helper';
import { userService } from '../user/service';
import { AppError } from '../../shared/utils/error.util';
import { authService as service } from './service';
import {
    ChangePasswordDto,
    ForgotPasswordDto,
    LoginDto,
    RegisterDto,
    ResetPasswordDto,
} from './dto';

/** Pesan sukses diambil dari i18n (`messageKey`), fallback ke teks Indonesia. */
const handle =
    (
        statusCode: number,
        messageKey: string,
        fallback: string,
        action: (req: Request) => Promise<unknown>,
    ): RequestHandler =>
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const data = await action(req);
            ResponseAPI.success(
                res,
                statusCode,
                getStringMessage(req, messageKey, fallback),
                data as object | undefined,
            );
        } catch (error) {
            next(error);
        }
    };

export class AuthController {
    register = handle(
        HTTP_STATUS.CREATED,
        'success.auth.register',
        'Registrasi berhasil. Periksa email untuk verifikasi.',
        (req) => service.register(req.body as RegisterDto),
    );

    verifyEmail = handle(
        HTTP_STATUS.OK,
        'success.auth.verify_email',
        'Email berhasil diverifikasi.',
        (req) => service.verifyEmail(convertToString(req.query['token']) ?? ''),
    );

    login = handle(HTTP_STATUS.OK, 'success.auth.login', 'Login berhasil.', (req) =>
        service.login(req.body as LoginDto),
    );

    forgotPassword = handle(
        HTTP_STATUS.OK,
        'success.auth.forgot_password',
        'Jika email terdaftar, instruksi reset kata sandi akan dikirim.',
        (req) => service.forgotPassword(req.body as ForgotPasswordDto),
    );

    resetPassword = handle(
        HTTP_STATUS.OK,
        'success.auth.reset_password',
        'Kata sandi berhasil diubah.',
        (req) =>
            service.resetPassword(
                req.body as ResetPasswordDto,
                convertToString(req.query['token']) ?? convertToString(req.body?.token) ?? '',
            ),
    );

    refreshToken = handle(
        HTTP_STATUS.OK,
        'success.auth.refresh_token',
        'Token berhasil diperbarui.',
        (req) => service.refreshToken(req.body.refresh_token as string),
    );

    logout = handle(HTTP_STATUS.OK, 'success.auth.logout', 'Logout berhasil.', (req) =>
        service.logout(req.user!.id),
    );

    me = handle(HTTP_STATUS.OK, 'success.auth.profile', 'Profil berhasil diambil.', (req) =>
        service.getProfile(req.user!.id),
    );

    changePasswordManually = handle(
        HTTP_STATUS.OK,
        'success.auth.change_password',
        'Kata sandi berhasil diubah.',
        (req) => {
            const body = req.body as ChangePasswordDto;
            return service.changePasswordManually(
                req.user!.id,
                body.old_password,
                body.new_password,
                makeBaseAudit(req, 'update'),
            );
        },
    );

    changeAvatar: RequestHandler = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        try {
            if (!req.file) {
                throw new AppError(
                    req.t?.('error.user.avatar_required') ?? 'File avatar wajib diunggah.',
                    HTTP_STATUS.BAD_REQUEST,
                );
            }
            const data = await userService.queueAvatarUpload(
                req.user!.id,
                req.file,
                makeBaseAudit(req, 'update'),
            );
            ResponseAPI.success(
                res,
                HTTP_STATUS.ACCEPTED,
                makeSuccessMessage(req, 'updated', 'avatar'),
                data,
            );
        } catch (error) {
            next(error);
        }
    };

    updateAccount: RequestHandler = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        try {
            const data = await userService.updateAccount(
                req.user!.id,
                { name: req.body.name, nip: req.body.nip, phone: req.body.phone },
                makeBaseAudit(req, 'update'),
            );
            ResponseAPI.success(
                res,
                HTTP_STATUS.OK,
                makeSuccessMessage(req, 'updated', 'akun'),
                data,
            );
        } catch (error) {
            next(error);
        }
    };
}
