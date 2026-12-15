import { body, param } from 'express-validator';
import {
    atLeastOneOf,
    listQueryValidation,
    maxLength,
    mustText,
    mustUUID,
    required,
    t,
} from '../../shared/utils/validation.util';
import { USER_SORT_FIELDS } from './dto';

const nameValidation = (optional = false) => {
    const validation = body('name');
    if (optional) validation.optional();
    else validation.exists().withMessage(required('name')).bail();
    return validation
        .isString()
        .withMessage(mustText('name'))
        .bail()
        .trim()
        .notEmpty()
        .withMessage(required('name'))
        .bail()
        .isLength({ max: 150 })
        .withMessage(maxLength('name', 150));
};

const nipValidation = (optional = false) => {
    const validation = body('nip');
    if (optional) validation.optional();
    else validation.exists().withMessage(required('nip')).bail();
    return validation
        .isString()
        .withMessage(mustText('nip'))
        .bail()
        .trim()
        .notEmpty()
        .withMessage(required('nip'))
        .bail()
        .isLength({ max: 50 })
        .withMessage(maxLength('nip', 50));
};

const emailValidation = (optional = false) => {
    const validation = body('email');
    if (optional) validation.optional();
    else validation.exists().withMessage(required('email')).bail();
    return validation
        .isEmail()
        .withMessage(t('error.default.invalidFormat', { m: 'email' }))
        .normalizeEmail();
};

const passwordValidation = (field: string, optional = false) => {
    const validation = body(field);
    if (optional) validation.optional();
    return validation
        .isString()
        .withMessage(mustText(field))
        .bail()
        .isLength({ min: 8, max: 72 })
        .withMessage(t('error.default.password_length'))
        .bail()
        .custom((value: string) => Buffer.byteLength(value, 'utf8') <= 72)
        .withMessage(t('error.default.password_length'));
};

const phoneValidation = () =>
    body('phone_number')
        .optional({ nullable: true })
        .isString()
        .withMessage(mustText('phone_number'))
        .bail()
        .isLength({ max: 150 })
        .withMessage(maxLength('phone_number', 150));

export const userListValidation = listQueryValidation(USER_SORT_FIELDS);
export const userIdValidation = [param('id').isUUID().withMessage(mustUUID('id'))];

export const userCreateValidation = [
    nameValidation(),
    nipValidation(),
    emailValidation(),
    passwordValidation('password'),
    phoneValidation(),
];

export const userUpdateValidation = [
    nameValidation(true),
    nipValidation(true),
    emailValidation(true),
    passwordValidation('password', true),
    phoneValidation(),
    atLeastOneOf(
        ['name', 'nip', 'email', 'password', 'phone_number'],
        t('error.default.required', {
            m: 'name, nip, email, password, atau phone_number',
        }),
    ),
];

export const userSetRolesValidation = [
    body('role_ids')
        .isArray()
        .withMessage(t('error.default.is_array', { m: 'role_ids' }))
        .bail(),
    body('role_ids.*').isUUID().withMessage(mustUUID('role_id')),
    body('role_ids')
        .custom((ids: unknown[]) => new Set(ids).size === ids.length)
        .withMessage(t('error.default.bad_request')),
];

export const userAccountUpdateValidation = [
    body('name')
        .optional()
        .isString()
        .withMessage(mustText('name'))
        .bail()
        .trim()
        .notEmpty()
        .withMessage(required('name'))
        .bail()
        .isLength({ max: 150 })
        .withMessage(maxLength('name', 150)),
    body('phone')
        .optional({ nullable: true })
        .isString()
        .withMessage(mustText('phone'))
        .bail()
        .isLength({ max: 150 })
        .withMessage(maxLength('phone', 150)),
    body('nip')
        .optional()
        .isString()
        .withMessage(mustText('nip'))
        .bail()
        .trim()
        .notEmpty()
        .withMessage(required('nip'))
        .bail()
        .isLength({ max: 50 })
        .withMessage(maxLength('nip', 50)),
    atLeastOneOf(
        ['name', 'nip', 'phone'],
        t('error.default.required', { m: 'name, nip, atau phone' }),
    ),
];
