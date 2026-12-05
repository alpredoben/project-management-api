import { body, param, query } from 'express-validator';
import {
    atLeastOneOf,
    listQueryValidation,
    mustUUID,
    required,
    t,
} from '../../shared/utils/validation.util';
import { PROJECT_MEMBER_SORT_FIELDS } from './dto';

const uuidValidation = (field: 'project_id' | 'user_id', optional = false) => {
    const validation = body(field);
    if (optional) validation.optional();
    else validation.exists().withMessage(required(field)).bail();
    return validation.isUUID().withMessage(mustUUID(field));
};

const positionIdValidation = () =>
    body('position_id').optional({ nullable: true }).isUUID().withMessage(mustUUID('position_id'));

const roleIdValidation = () =>
    body('role_id').optional({ nullable: true }).isUUID().withMessage(mustUUID('role_id'));

export const projectMemberListValidation = [
    ...listQueryValidation(PROJECT_MEMBER_SORT_FIELDS),
    query('project_id').optional().isUUID().withMessage(mustUUID('project_id')),
];

export const projectMemberIdValidation = [param('id').isUUID().withMessage(mustUUID('id'))];

export const projectMemberCreateValidation = [
    uuidValidation('project_id'),
    uuidValidation('user_id'),
    roleIdValidation(),
    positionIdValidation(),
];

export const projectMemberUpdateValidation = [
    uuidValidation('project_id', true),
    uuidValidation('user_id', true),
    positionIdValidation(),
    atLeastOneOf(
        ['project_id', 'user_id'],
        t('error.default.required', {
            m: 'project_id or  user_id',
        }),
    ),
];
