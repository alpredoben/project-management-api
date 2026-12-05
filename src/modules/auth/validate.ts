import { Request } from 'express';
import { body, Meta, query, ValidationChain } from 'express-validator';
import { mustText, required } from '../../shared/utils/validation.util';
import { getStringMessage } from '../../shared/utils/helper';

/**
 * Pesan i18n yang dievaluasi saat request (bukan saat modul di-import).
 * Memanggil t() di level modul berisiko mengembalikan key mentah karena
 * i18next belum tentu selesai inisialisasi.
 */
const msg =
    (key: string, fallback: string) =>
    (_value: unknown, { req }: Meta): string =>
        getStringMessage(req as unknown as Request, key, fallback);

const passwordLengthMessage = msg(
    'error.default.password_length',
    'Kata sandi harus terdiri dari 8 hingga 72 karakter.',
);
const passwordMismatchMessage = msg(
    'error.default.password_mismatch',
    'Konfirmasi kata sandi tidak cocok.',
);

const TOKEN_INVALID = 'Token tidak valid.';

// Email: trim + lowercase saja. normalizeEmail() sengaja tidak dipakai karena
// menghapus titik/tag '+' pada alamat Gmail sehingga email asli user berubah.
const emailRule = (): ValidationChain =>
    body('email')
        .isString()
        .withMessage('Email tidak valid.')
        .bail()
        .trim()
        .toLowerCase()
        .isEmail()
        .withMessage('Email tidak valid.')
        .bail()
        .isLength({ max: 150 })
        .withMessage('Email maksimal 150 karakter.');

const passwordRules = (
    field: string,
    typeMessage: string | typeof passwordLengthMessage = 'Kata sandi harus berupa teks.',
): ValidationChain =>
    body(field)
        .isString()
        .withMessage(typeMessage)
        .bail()
        .isLength({ min: 8, max: 72 })
        .withMessage(passwordLengthMessage)
        .bail()
        .custom((value: string) => Buffer.byteLength(value, 'utf8') <= 72)
        .withMessage(passwordLengthMessage);

const confirmRule = (field: string, target: string): ValidationChain =>
    body(field)
        .isString()
        .withMessage(passwordMismatchMessage)
        .bail()
        .custom((value, { req }) => value === req.body?.[target])
        .withMessage(passwordMismatchMessage);

// Token dibuat dengan randomBytes(32).toString("hex") => 64 karakter hex.
const hexTokenRules = (chain: ValidationChain): ValidationChain =>
    chain
        .isString()
        .withMessage(TOKEN_INVALID)
        .bail()
        .trim()
        .isHexadecimal()
        .withMessage(TOKEN_INVALID)
        .bail()
        .isLength({ min: 64, max: 64 })
        .withMessage(TOKEN_INVALID);

export const registerValidation: ValidationChain[] = [
    body('name')
        .isString()
        .withMessage('Nama wajib diisi.')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Nama wajib diisi.')
        .bail()
        .isLength({ max: 150 })
        .withMessage('Nama maksimal 150 karakter.'),
    body('nip')
        .isString()
        .withMessage('NIP wajib diisi dan maksimal 50 karakter.')
        .bail()
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('NIP wajib diisi dan maksimal 50 karakter.'),
    emailRule(),
    passwordRules('password'),
    confirmRule('confirm_password', 'password'),
];

export const loginValidation: ValidationChain[] = [
    emailRule(),
    // Password valid maksimal 72 byte (batas bcrypt) => tidak mungkin > 72 karakter.
    body('password')
        .isString()
        .notEmpty()
        .withMessage('Kata sandi wajib diisi.')
        .bail()
        .isLength({ max: 72 })
        .withMessage(passwordLengthMessage),
    body('remember_password')
        .optional()
        .isBoolean()
        .toBoolean()
        .withMessage('remember_password harus bernilai boolean.'),
];

export const verifiedEmailValidation: ValidationChain[] = [
    hexTokenRules(query('token').notEmpty().withMessage('Token wajib diisi.').bail()),
];

export const forgotPasswordValidation: ValidationChain[] = [emailRule()];

export const resetPasswordValidation: ValidationChain[] = [
    hexTokenRules(query('token').optional()),
    hexTokenRules(body('token').optional()),
    passwordRules('new_password'),
    confirmRule('confirm_password', 'new_password'),
    body('token')
        .custom((value, { req }) => Boolean(value || req.query?.['token']))
        .withMessage('Token reset wajib diisi melalui query atau body.'),
];

// Controller membutuhkan refresh_token, jadi wajib (sebelumnya optional sehingga
// nilai yang diteruskan ke service bisa berupa string "undefined").
export const refreshTokenValidation: ValidationChain[] = [
    body('refresh_token')
        .isString()
        .withMessage('refresh_token tidak valid.')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('refresh_token wajib diisi.')
        .bail()
        .isJWT()
        .withMessage('refresh_token tidak valid.'),
];

export const changePasswordValidation: ValidationChain[] = [
    body('old_password').isString().notEmpty().withMessage(required('old_password')),
    passwordRules('new_password', mustText('new_password')),
    confirmRule('confirm_password', 'new_password'),
];
