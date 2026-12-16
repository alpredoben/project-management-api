export type DueFilter = 'all' | 'today' | 'this_week' | 'overdue';
export type HealthFilter = 'all' | 'on_track' | 'at_risk' | 'delayed';

export interface ExecutiveDashboardQuery {
    workspaceId?: string;
    healthStatus?: HealthFilter;
    projectStatusId?: string;
    search?: string;
}

export interface ProjectManagerDashboardQuery {
    projectId?: string;
    milestoneId?: string;
    memberId?: string;
}

export interface WorkMemberDashboardQuery {
    userId?: string;
    workspaceId?: string;
    projectId?: string;
    statusId?: string;
    dueFilter?: DueFilter;
    activityLimit?: number;
}
