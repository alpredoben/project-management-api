import { HTTP_STATUS } from '../../shared/constants';
import { handle, handleList, pick } from '../../shared/utils/controller.util';
import { makeBaseAudit, reqIdParam } from '../../shared/utils/helper';
import { WORKSPACE_MEMBER_SORT_FIELDS, WorkspaceMemberSortField } from './dto';
import { workspaceMemberService as service } from './service';

export class WorkspaceMemberController {
    fetchPagination = handleList<WorkspaceMemberSortField, 'workspace_id' | 'project_id'>(
        'anggota workspace',
        WORKSPACE_MEMBER_SORT_FIELDS,
        'joined_at',
        (query) => service.fetchPagination(query),
        'DESC',
        ['workspace_id', 'project_id'],
    );

    findById = handle(HTTP_STATUS.OK, 'retrieved', 'anggota workspace', (req) =>
        service.findById(reqIdParam(req)),
    );

    create = handle(HTTP_STATUS.CREATED, 'created', 'anggota workspace', (req) =>
        service.create({
            workspace_id: req.body.workspace_id,
            user_id: req.body.user_id,
            position_id: req.body.position_id ?? null,
            joined_at: new Date(),
            ...makeBaseAudit(req, 'create'),
        }),
    );

    update = handle(HTTP_STATUS.OK, 'updated', 'anggota workspace', (req) =>
        service.update(reqIdParam(req), {
            ...pick(req.body, ['workspace_id', 'user_id', 'position_id']),
            ...makeBaseAudit(req, 'update'),
        }),
    );

    delete = handle(HTTP_STATUS.OK, 'deleted', 'anggota workspace', (req) =>
        service.delete(reqIdParam(req), makeBaseAudit(req, 'delete')),
    );
}
