import { RequestHandler } from "express";
import multer from "multer";
import { HTTP_STATUS } from "../../shared/constants";
import { AppError } from "../../shared/utils/error.util";

const allowedTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const extension = file.originalname
      .slice(file.originalname.lastIndexOf("."))
      .toLowerCase();
    if (allowedTypes[extension] !== file.mimetype) {
      callback(
        new AppError(
          req.t?.("error.workspace.invalid_logo_format") ??
            "Logo workspace hanya boleh berupa JPG, JPEG, atau PNG.",
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
      return;
    }
    callback(null, true);
  },
}).single("file_logo");

const hasValidImageSignature = (file: Express.Multer.File): boolean => {
  if (file.mimetype === "image/png") {
    return (
      file.buffer.length >= 8 &&
      file.buffer
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  return (
    file.buffer.length >= 3 &&
    file.buffer[0] === 0xff &&
    file.buffer[1] === 0xd8 &&
    file.buffer[2] === 0xff
  );
};

export const uploadWorkspaceLogo: RequestHandler = (req, res, next) => {
  upload(req, res, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }
    if (req.file && !hasValidImageSignature(req.file)) {
      next(
        new AppError(
          req.t?.("error.workspace.invalid_logo_file") ??
            "File logo bukan gambar JPG, JPEG, atau PNG yang valid.",
          HTTP_STATUS.BAD_REQUEST,
        ),
      );
      return;
    }
    next();
  });
};
