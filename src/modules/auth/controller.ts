import { NextFunction, Request, RequestHandler, Response } from "express";
import { HTTP_STATUS } from "../../shared/constants";
import { ResponseAPI } from "../../shared/utils/response-api.util";
import {
  makeBaseAudit,
  makeSuccessMessage,
  reqIdParam,
} from "../../shared/utils/helper";
import { userService } from "../user/service";
import { AppError } from "../../shared/utils/error.util";
import { authService as service } from "./service";

const handle =
  (
    statusCode: number,
    message: string,
    action: (req: Request) => Promise<unknown>,
  ): RequestHandler =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await action(req);
      ResponseAPI.success(res, statusCode, message, data as object | undefined);
    } catch (error) {
      next(error);
    }
  };

export class AuthController {
  register = handle(
    HTTP_STATUS.CREATED,
    "Registrasi berhasil. Periksa email untuk verifikasi.",
    (req) => service.register(req.body),
  );

  verifyEmail = handle(HTTP_STATUS.OK, "Email berhasil diverifikasi.", (req) =>
    service.verifyEmail(String(req.query["token"])),
  );

  login = handle(HTTP_STATUS.OK, "Login berhasil.", (req) =>
    service.login(req.body),
  );

  forgotPassword = handle(
    HTTP_STATUS.OK,
    "Jika email terdaftar, instruksi reset kata sandi akan dikirim.",
    (req) => service.forgotPassword(req.body),
  );

  resetPassword = handle(HTTP_STATUS.OK, "Kata sandi berhasil diubah.", (req) =>
    service.resetPassword(
      req.body,
      String(req.query["token"] ?? (req.body ?? {}).token),
    ),
  );

  refreshToken = handle(HTTP_STATUS.OK, "Token berhasil diperbarui.", (req) =>
    service.refreshToken(
      String(req.body.access_token ?? req.body.refresh_token),
    ),
  );

  logout = handle(HTTP_STATUS.OK, "Logout berhasil.", (req) =>
    service.logout(req.user!.id),
  );

  me = handle(HTTP_STATUS.OK, "Profil berhasil diambil.", (req) =>
    service.getProfile(req.user!.id),
  );

  changePasswordManually = handle(
    HTTP_STATUS.OK,
    "Kata sandi berhasil diubah.",
    (req) =>
      service.changePasswordManually(
        req.user!.id,
        req.body.old_password,
        req.body.new_password,
        makeBaseAudit(req, "update"),
      ),
  );

  changeAvatar: RequestHandler = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.file) {
        throw new AppError(
          req.t?.("error.user.avatar_required") ??
            "File avatar wajib diunggah.",
          HTTP_STATUS.BAD_REQUEST,
        );
      }
      const data = await userService.queueAvatarUpload(
        req.user!.id,
        req.file,
        makeBaseAudit(req, "update"),
      );
      ResponseAPI.success(
        res,
        HTTP_STATUS.ACCEPTED,
        makeSuccessMessage(req, "updated", "avatar"),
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
        { name: req.body.name, phone: req.body.phone },
        makeBaseAudit(req, "update"),
      );
      ResponseAPI.success(
        res,
        HTTP_STATUS.OK,
        makeSuccessMessage(req, "updated", "akun"),
        data,
      );
    } catch (error) {
      next(error);
    }
  };

  
}
