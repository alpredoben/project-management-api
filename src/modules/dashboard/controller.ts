import { Request } from 'express';
import { HTTP_STATUS } from '../../shared/constants';
import { handle } from '../../shared/utils/controller.util';
import { badError } from '../../shared/utils/error.util';
import { convertToString } from '../../shared/utils/helper';
import { DueFilter, HealthFilter } from './dto';
import { dashboardService as service } from './service';

const getAuthUserId = (req: Request): string => {
    const userId = (req as any).user?.id ?? (req as any).user?.userId;
    if (!userId) {
        throw badError('User tidak teridentifikasi pada sesi autentikasi');
    }
    return String(userId);
};

export class DashboardController {
    executive = handle(HTTP_STATUS.OK, 'retrieved', 'dashboard executive', (req) => {
        const userId = getAuthUserId(req);
        const workspaceId = convertToString(req.query['workspace_id'])?.trim() || undefined;

        return service.getExecutiveDashboard(userId, {
            workspaceId,
            healthStatus: (convertToString(req.query['health_status']) as HealthFilter) || 'all',
            projectStatusId: convertToString(req.query['project_status_id'])?.trim() || undefined,
            search: convertToString(req.query['search'])?.trim() || undefined,
        });
    });

    projectManager = handle(HTTP_STATUS.OK, 'retrieved', 'dashboard project manager', (req) => {
        const userId = getAuthUserId(req);
        const projectId = convertToString(req.query['project_id'])?.trim() || undefined;

        return service.getProjectManagerDashboard(userId, {
            projectId,
            milestoneId: convertToString(req.query['milestone_id'])?.trim() || undefined,
            memberId: convertToString(req.query['member_id'])?.trim() || undefined,
        });
    });

    workMembers = handle(HTTP_STATUS.OK, 'retrieved', 'dashboard work members', (req) => {
        const authUserId = getAuthUserId(req);
        const queryUserId = convertToString(req.query['user_id'])?.trim() || authUserId;
        const rawLimit = Number(convertToString(req.query['activity_limit']));
        const rawDue = convertToString(req.query['due_filter'])?.trim().toLowerCase() as
            DueFilter | undefined;
        const allowedDue: DueFilter[] = ['all', 'today', 'this_week', 'overdue'];
        const dueFilter: DueFilter = rawDue && allowedDue.includes(rawDue) ? rawDue : 'all';

        return service.getWorkMemberDashboard({
            userId: queryUserId,
            workspaceId: convertToString(req.query['workspace_id'])?.trim() || undefined,
            projectId: convertToString(req.query['project_id'])?.trim() || undefined,
            statusId: convertToString(req.query['status_id'])?.trim() || undefined,
            dueFilter,
            activityLimit: Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 15,
        });
    });

    refresh = handle(HTTP_STATUS.OK, 'updated', 'materialized view dashboard', () =>
        service.refreshViews(),
    );
}
