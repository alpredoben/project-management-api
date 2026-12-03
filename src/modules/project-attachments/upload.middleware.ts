import { NextFunction, Request, RequestHandler, Response } from "express";
import multer, { MulterError } from "multer";
import path from "path";
import { HTTP_STATUS } from "../../shared/constants";
import { AppError } from "../../shared/utils/error.util";

export const PROJECT_ATTACHMENT_FIELD = "file_attachment";
export const PROJECT_ATTACHMENT_MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".csv",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".zip",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PROJECT_ATTACHMENT_MAX_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
      cb(
        new AppError(
          `Tipe file ${ext || "(tanpa ekstensi)"} tidak diizinkan`,
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
      return;
    }
    cb(null, true);
  },
}).single(PROJECT_ATTACHMENT_FIELD);

/** Multipart parser untuk satu file `file_attachment`; error multer -> AppError 400. */
export const uploadAttachment: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  upload(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? `Ukuran file maksimal ${PROJECT_ATTACHMENT_MAX_SIZE / 1024 / 1024} MB`
          : err.code === "LIMIT_UNEXPECTED_FILE"
            ? `Gunakan field "${PROJECT_ATTACHMENT_FIELD}" dengan satu file`
            : err.message;
      return next(new AppError(message, HTTP_STATUS.BAD_REQUEST));
    }
    return next(err);
  });
};