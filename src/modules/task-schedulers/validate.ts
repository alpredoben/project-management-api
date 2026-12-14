import { body, param, query } from 'express-validator';
import { TASK_SCHEDULER_SORT_FIELDS } from './dto';
import {
    atLeastOneOf,
    listQueryValidation,
    maxLength,
    mustUUID,
    required,
    t,
} from '../../shared/utils/validation.util';

const uuidBodyValidation = (field: 'task_id' | 'user_id', optional = false) => {
    const validation = body(field);

    if (optional) {
        validation.optional({ nullable: true });
    } else {
        validation.exists().withMessage(required(field)).bail();
    }

    return validation.isUUID().withMessage(mustUUID(field));
};

const dateTimeValidation = (field: 'start_time' | 'end_time', optional = false) => {
    const validation = body(field);

    if (optional) validation.optional();

    return validation
        .isISO8601({ strict: true })
        .withMessage(t('error.default.invalid_date'))
        .bail()
        .toDate();
};

const actualHoursValidation = (optional = false) => {
    const validation = body('actual_hours');

    if (optional) {
        validation.optional({ nullable: true });
    }

    return validation
        .isDecimal({ decimal_digits: '0,2' })
        .withMessage(t('error.default.invalid_number'))
        .bail()
        .custom((value) => Number(value) >= 0)
        .withMessage(t('error.default.invalid_number'));
};

const statusValidation = (optional = false) => {
    const validation = body('status');

    if (optional) {
        validation.optional({ nullable: true });
    }

    return validation
        .isString()
        .withMessage(t('error.default.invalid_text'))
        .bail()
        .trim()
        .isLength({ max: 50 })
        .withMessage(maxLength('status', 50));
};

const notesValidation = () => body('notes').optional({ nullable: true });

export const taskSchedulerListValidation = [
    ...listQueryValidation(TASK_SCHEDULER_SORT_FIELDS),
    query('task_id').optional().isUUID().withMessage(mustUUID('task_id')),
    query('user_id').optional().isUUID().withMessage(mustUUID('user_id')),
    query('status').optional().isString().trim().isLength({ max: 50 }),
];

export const taskSchedulerIdValidation = [param('id').isUUID().withMessage(mustUUID('id'))];

export const taskSchedulerCreateValidation = [
    uuidBodyValidation('task_id', true),
    uuidBodyValidation('user_id', true),
    dateTimeValidation('start_time'),
    dateTimeValidation('end_time'),
    actualHoursValidation(true),
    statusValidation(true),
    notesValidation(),
];

export const taskSchedulerUpdateValidation = [
    uuidBodyValidation('task_id', true),
    uuidBodyValidation('user_id', true),
    dateTimeValidation('start_time', true),
    dateTimeValidation('end_time', true),
    actualHoursValidation(true),
    statusValidation(true),
    notesValidation(),
    atLeastOneOf(
        ['task_id', 'user_id', 'start_time', 'end_time', 'actual_hours', 'status', 'notes'],
        t('error.default.required', {
            m: 'task_id, user_id, start_time, end_time, actual_hours, status, notes',
        }),
    ),
];
