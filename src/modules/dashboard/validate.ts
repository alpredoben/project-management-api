import { query } from 'express-validator';
import { mustUUID } from '../../shared/utils/validation.util';

const optionalUUIDQuery = (field: string) =>
    query(field).optional({ values: 'falsy' }).isUUID().withMessage(mustUUID(field));

export const executiveDashboardValidation = [
    optionalUUIDQuery('workspace_id'),
    query('health_status')
        .optional({ values: 'falsy' })
        .isIn(['all', 'on_track', 'at_risk', 'delayed'])
        .withMessage('health_status harus salah satu dari: all, on_track, at_risk, delayed'),
    optionalUUIDQuery('project_status_id'),
    query('search').optional({ values: 'falsy' }).isString().trim().isLength({ max: 150 }),
];

export const projectManagerDashboardValidation = [
    optionalUUIDQuery('project_id'),
    optionalUUIDQuery('milestone_id'),
    optionalUUIDQuery('member_id'),
];

export const workMemberDashboardValidation = [
    optionalUUIDQuery('user_id'),
    optionalUUIDQuery('workspace_id'),
    optionalUUIDQuery('project_id'),
    optionalUUIDQuery('status_id'),
    query('due_filter')
        .optional({ values: 'falsy' })
        .isIn(['all', 'today', 'this_week', 'overdue'])
        .withMessage('due_filter harus salah satu dari: all, today, this_week, overdue'),
    query('activity_limit')
        .optional({ values: 'falsy' })
        .isInt({ min: 1, max: 50 })
        .withMessage('activity_limit harus berupa angka 1 sampai 50')
        .toInt(),
];
