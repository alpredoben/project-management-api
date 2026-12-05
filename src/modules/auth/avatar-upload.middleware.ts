import { RequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../../shared/utils/error.util';
import { HTTP_STATUS } from '../../shared/constants';

const allowedTypes: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
};

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, callback) => {
        const dot = file.originalname.lastIndexOf('.');
        const extension = dot === -1 ? '' : file.originalname.slice(dot).toLowerCase();
        if (allowedTypes[extension] !== file.mimetype) {
            callback(
                new AppError(
                    _req.t?.('error.user.invalid_avatar_format') ??
                        'File avatar hanya boleh berupa JPG, JPEG, atau PNG.',
                    HTTP_STATUS.BAD_REQUEST,
                ),
            );
            return;
        }
        callback(null, true);
    },
}).single('file_avatar');

const hasValidImageSignature = (file: Express.Multer.File): boolean => {
    if (file.mimetype === 'image/png') {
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

export const uploadAvatar: RequestHandler = (req, res, next) => {
    upload(req, res, (error?: unknown) => {
        if (error) {
            // MulterError (file terlalu besar, field salah, dll.) dipetakan ke 400
            // supaya tidak jatuh menjadi 500 di error handler.
            if (error instanceof multer.MulterError) {
                next(
                    new AppError(
                        error.code === 'LIMIT_FILE_SIZE'
                            ? (req.t?.('error.user.avatar_too_large') ??
                                  'Ukuran avatar maksimal 5 MB.')
                            : (req.t?.('error.user.invalid_avatar_file') ??
                                  'File avatar tidak ditemukan atau bukan gambar yang valid.'),
                        HTTP_STATUS.BAD_REQUEST,
                    ),
                );
                return;
            }
            next(error);
            return;
        }
        if (!req.file || !hasValidImageSignature(req.file)) {
            next(
                new AppError(
                    req.t?.('error.user.invalid_avatar_file') ??
                        'File avatar tidak ditemukan atau bukan gambar yang valid.',
                    HTTP_STATUS.BAD_REQUEST,
                ),
            );
            return;
        }
        next();
    });
};
