import { body, param, query } from 'express-validator';
import {
    atLeastOneOf,
    listQueryValidation,
    mustUUID,
    required,
    t,
} from '../../shared/utils/validation.util';
import { WORKSPACE_MEMBER_SORT_FIELDS } from './dto';

const uuidValidation = (field: 'workspace_id' | 'user_id', optional = false) => {
    const validation = body(field);
    if (optional) validation.optional();
    else validation.exists().withMessage(required(field)).bail();
    return validation.isUUID().withMessage(mustUUID(field));
};

const positionIdValidation = () =>
    body('position_id').optional({ nullable: true }).isUUID().withMessage(mustUUID('position_id'));

export const workspaceMemberListValidation = [
    ...listQueryValidation(WORKSPACE_MEMBER_SORT_FIELDS),
    query('workspace_id').optional().isUUID().withMessage(mustUUID('workspace_id')),
    query('project_id').optional().isUUID().withMessage(mustUUID('project_id')),
];

export const workspaceMemberIdValidation = [param('id').isUUID().withMessage(mustUUID('id'))];

export const workspaceMemberCreateValidation = [
    uuidValidation('workspace_id'),
    uuidValidation('user_id'),
    positionIdValidation(),
];

export const workspaceMemberUpdateValidation = [
    uuidValidation('workspace_id', true),
    uuidValidation('user_id', true),
    positionIdValidation(),
    atLeastOneOf(
        ['workspace_id', 'user_id', 'position_id'],
        t('error.default.required', {
            m: 'workspace_id, user_id atau position_id',
        }),
    ),
];
