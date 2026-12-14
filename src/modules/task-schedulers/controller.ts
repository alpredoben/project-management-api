import { HTTP_STATUS } from '../../shared/constants';
import { handle, handleList, pick } from '../../shared/utils/controller.util';
import { makeBaseAudit, reqIdParam } from '../../shared/utils/helper';
import { TASK_SCHEDULER_SORT_FIELDS, TaskSchedulerSortField } from './dto';
import { taskSchedulerService as service } from './service';

export class TaskSchedulerController {
    fetchAll = handle(HTTP_STATUS.OK, 'retrieved', 'task scheduler', () => service.fetchAll());

    fetchPagination = handleList<TaskSchedulerSortField, 'task_id' | 'user_id' | 'status'>(
        'task scheduler',
        TASK_SCHEDULER_SORT_FIELDS,
        'start_time',
        (query) => service.fetchPagination(query),
        'ASC',
        ['task_id', 'user_id', 'status'],
    );

    findById = handle(HTTP_STATUS.OK, 'retrieved', 'task scheduler', (req) =>
        service.findById(reqIdParam(req)),
    );

    create = handle(HTTP_STATUS.CREATED, 'created', 'task scheduler', (req) =>
        service.create({
            task_id: req.body.task_id ?? null,
            user_id: req.body.user_id ?? null,
            start_time: new Date(req.body.start_time),
            end_time: new Date(req.body.end_time),
            actual_hours: req.body.actual_hours ?? '0.00',
            status: req.body.status ?? 'scheduled',
            notes: req.body.notes !== undefined && req.body.notes !== '' ? req.body.notes : null,
            ...makeBaseAudit(req, 'create'),
        }),
    );

    update = handle(HTTP_STATUS.OK, 'updated', 'task scheduler', (req) =>
        service.update(reqIdParam(req), {
            ...pick(req.body, ['task_id', 'user_id', 'actual_hours', 'status', 'notes']),
            ...(req.body.start_time !== undefined
                ? { start_time: new Date(req.body.start_time) }
                : {}),
            ...(req.body.end_time !== undefined ? { end_time: new Date(req.body.end_time) } : {}),
            ...makeBaseAudit(req, 'update'),
        }),
    );

    delete = handle(HTTP_STATUS.OK, 'deleted', 'task scheduler', (req) =>
        service.delete(reqIdParam(req), makeBaseAudit(req, 'delete')),
    );
}
