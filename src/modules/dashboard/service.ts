import { forbiddenError, notFoundError } from '../../shared/utils/error.util';
import {
    DueFilter,
    ExecutiveDashboardQuery,
    ProjectManagerDashboardQuery,
    WorkMemberDashboardQuery,
} from './dto';
import { DashboardRepository } from './repository';

export class DashboardService {
    private readonly repository: DashboardRepository;

    constructor() {
        this.repository = new DashboardRepository();
    }

    async getExecutiveDashboard(userId: string, query: ExecutiveDashboardQuery) {
        if (query.workspaceId) {
            const isMember = await this.repository.isWorkspaceMember(query.workspaceId, userId);
            if (!isMember) {
                throw forbiddenError('Anda bukan anggota aktif pada workspace yang diminta');
            }
        }

        const [projects, nearestOverdueMilestones] = await Promise.all([
            this.repository.getExecutiveProjects(query),
            this.repository.getOverdueMilestoneProjects(query.workspaceId),
        ]);

        const totalProjects = projects.length;
        const onTrackCount = projects.filter((p) => p.health_status === 'on_track').length;
        const atRiskCount = projects.filter((p) => p.health_status === 'at_risk').length;
        const delayedCount = projects.filter((p) => p.health_status === 'delayed').length;

        const pct = (count: number) =>
            totalProjects > 0 ? Number(((count / totalProjects) * 100).toFixed(2)) : 0;

        const totalCompletedMilestones = projects.reduce(
            (acc, p) => acc + Number(p.completed_milestones ?? 0),
            0,
        );

        const workspaceMembersMap = new Map<string, number>();
        for (const p of projects) {
            if (p.workspace_id && !workspaceMembersMap.has(p.workspace_id)) {
                workspaceMembersMap.set(p.workspace_id, Number(p.workspace_active_members ?? 0));
            }
        }
        const activeMembersPerWorkspace = Array.from(workspaceMembersMap.values()).reduce(
            (acc, count) => acc + count,
            0,
        );

        const statusMap = new Map<
            string,
            {
                status_id: string | null;
                status_name: string;
                color_code: string;
                sequence_order: number;
                count: number;
            }
        >();

        for (const p of projects) {
            const key = p.project_status_id ?? 'unassigned';
            const current = statusMap.get(key);
            if (current) {
                current.count += 1;
            } else {
                statusMap.set(key, {
                    status_id: p.project_status_id,
                    status_name: p.project_status_name,
                    color_code: p.project_status_color,
                    sequence_order: p.project_status_order,
                    count: 1,
                });
            }
        }

        const statusBreakdown = Array.from(statusMap.values()).sort(
            (a, b) => a.sequence_order - b.sequence_order,
        );

        return {
            scope: query.workspaceId ? 'workspace' : 'portfolio',
            workspace_id: query.workspaceId ?? null,
            kpis: {
                total_active_projects: totalProjects,
                health_percentage: {
                    on_track: pct(onTrackCount),
                    at_risk: pct(atRiskCount),
                    delayed: pct(delayedCount),
                },
                health_counts: {
                    on_track: onTrackCount,
                    at_risk: atRiskCount,
                    delayed: delayedCount,
                },
                total_completed_milestones: totalCompletedMilestones,
                active_members_per_workspace: activeMembersPerWorkspace,
            },
            visualizations: {
                project_progress: projects.map((p) => ({
                    project_id: p.project_id,
                    project_name: p.project_name,
                    project_key: p.project_key,
                    workspace_id: p.workspace_id,
                    workspace_name: p.workspace_name,
                    progress_percentage: Number(p.progress_percentage ?? 0),
                    completed_tasks: Number(p.completed_tasks ?? 0),
                    total_tasks: Number(p.total_tasks ?? 0),
                    completed_milestones: Number(p.completed_milestones ?? 0),
                    total_milestones: Number(p.total_milestones ?? 0),
                    health_status: p.health_status,
                })),
                project_status_breakdown: statusBreakdown,
                projects_with_overdue_milestones: nearestOverdueMilestones,
            },
        };
    }

    async getProjectManagerDashboard(userId: string, query: ProjectManagerDashboardQuery) {
        if (query.projectId) {
            const isMember = await this.repository.isProjectMember(query.projectId, userId);
            if (!isMember) {
                throw forbiddenError('Anda bukan anggota aktif pada project yang diminta');
            }

            const rows = await this.repository.getProjectManagerDashboard(query);
            const data = rows[0] ?? null;
            if (!data) {
                throw notFoundError('dashboard project');
            }

            return {
                scope: 'project',
                project: {
                    id: data.project_id,
                    workspace_id: data.workspace_id,
                    workspace_name: data.workspace_name ?? null,
                    name: data.project_name,
                    key: data.project_key,
                },
                kpis: {
                    milestone_completion_rate: Number(data.milestone_completion_rate ?? 0),
                    completed_milestones: Number(data.completed_milestones ?? 0),
                    total_milestones: Number(data.total_milestones ?? 0),
                    task_completion_rate: Number(data.task_completion_rate ?? 0),
                    completed_tasks: Number(data.completed_tasks ?? 0),
                    total_tasks: Number(data.total_tasks ?? 0),
                    overdue_tasks: Number(data.overdue_tasks ?? 0),
                    unassigned_tasks: Number(data.unassigned_tasks ?? 0),
                },
                visualizations: {
                    milestone_timeline: data.milestone_timeline,
                    task_status_distribution: data.task_status_distribution,
                    member_workload_table: data.member_workloads,
                },
            };
        }

        const allRows = await this.repository.getProjectManagerDashboard(query);
        const accessibleRows = [];
        for (const row of allRows) {
            const isMember = await this.repository.isProjectMember(row.project_id, userId);
            if (isMember) {
                accessibleRows.push(row);
            }
        }

        const totalMilestones = accessibleRows.reduce(
            (acc, r) => acc + Number(r.total_milestones ?? 0),
            0,
        );
        const completedMilestones = accessibleRows.reduce(
            (acc, r) => acc + Number(r.completed_milestones ?? 0),
            0,
        );
        const totalTasks = accessibleRows.reduce((acc, r) => acc + Number(r.total_tasks ?? 0), 0);
        const completedTasks = accessibleRows.reduce(
            (acc, r) => acc + Number(r.completed_tasks ?? 0),
            0,
        );
        const overdueTasks = accessibleRows.reduce(
            (acc, r) => acc + Number(r.overdue_tasks ?? 0),
            0,
        );
        const unassignedTasks = accessibleRows.reduce(
            (acc, r) => acc + Number(r.unassigned_tasks ?? 0),
            0,
        );

        const milestoneCompletionRate =
            totalMilestones > 0
                ? Number(((completedMilestones / totalMilestones) * 100).toFixed(2))
                : 0;
        const taskCompletionRate =
            totalTasks > 0 ? Number(((completedTasks / totalTasks) * 100).toFixed(2)) : 0;

        return {
            scope: 'projects',
            filters_applied: {
                project_id: null,
                milestone_id: query.milestoneId ?? null,
                member_id: query.memberId ?? null,
            },
            kpis: {
                total_projects: accessibleRows.length,
                milestone_completion_rate: milestoneCompletionRate,
                completed_milestones: completedMilestones,
                total_milestones: totalMilestones,
                task_completion_rate: taskCompletionRate,
                completed_tasks: completedTasks,
                total_tasks: totalTasks,
                overdue_tasks: overdueTasks,
                unassigned_tasks: unassignedTasks,
            },
            projects: accessibleRows.map((data) => ({
                project: {
                    id: data.project_id,
                    workspace_id: data.workspace_id,
                    workspace_name: data.workspace_name ?? null,
                    name: data.project_name,
                    key: data.project_key,
                },
                kpis: {
                    milestone_completion_rate: Number(data.milestone_completion_rate ?? 0),
                    completed_milestones: Number(data.completed_milestones ?? 0),
                    total_milestones: Number(data.total_milestones ?? 0),
                    task_completion_rate: Number(data.task_completion_rate ?? 0),
                    completed_tasks: Number(data.completed_tasks ?? 0),
                    total_tasks: Number(data.total_tasks ?? 0),
                    overdue_tasks: Number(data.overdue_tasks ?? 0),
                    unassigned_tasks: Number(data.unassigned_tasks ?? 0),
                },
                visualizations: {
                    milestone_timeline: data.milestone_timeline,
                    task_status_distribution: data.task_status_distribution,
                    member_workload_table: data.member_workloads,
                },
            })),
        };
    }

    async getWorkMemberDashboard(query: WorkMemberDashboardQuery) {
        const dueFilter: DueFilter = query.dueFilter ?? 'all';
        const activityLimit = query.activityLimit ?? 15;

        const [allUserTasks, filteredTasks, recentActivities] = await Promise.all([
            this.repository.getWorkMemberTasks({
                userId: query.userId,
                workspaceId: query.workspaceId,
                projectId: query.projectId,
                dueFilter: 'all',
            }),
            this.repository.getWorkMemberTasks({
                ...query,
                dueFilter,
            }),
            this.repository.getRecentTaskActivities(
                query.userId ?? '',
                query.workspaceId,
                activityLimit,
            ),
        ]);

        const dueTodayCount = allUserTasks.filter((t) => t.is_due_today).length;
        const dueThisWeekCount = allUserTasks.filter((t) => t.is_due_this_week).length;
        const overdueCount = allUserTasks.filter((t) => t.is_overdue).length;
        const activeProjectsCount = allUserTasks[0]?.active_projects_count ?? 0;

        return {
            scope: 'user',
            user_id: query.userId,
            kpis: {
                due_today_tasks: dueTodayCount,
                due_this_week_tasks: dueThisWeekCount,
                overdue_tasks: overdueCount,
                active_projects_count: activeProjectsCount,
            },
            visualizations: {
                prioritized_tasks: filteredTasks.map((t) => ({
                    task_id: t.task_id,
                    task_key: t.task_key,
                    title: t.task_title,
                    priority: t.priority,
                    priority_score: t.priority_score,
                    start_date: t.start_date,
                    end_date: t.end_date,
                    is_due_today: t.is_due_today,
                    is_due_this_week: t.is_due_this_week,
                    is_overdue: t.is_overdue,
                    is_done: t.is_done,
                    project: {
                        id: t.project_id,
                        name: t.project_name,
                        key: t.project_key,
                    },
                    milestone: t.milestone_id
                        ? {
                              id: t.milestone_id,
                              title: t.milestone_title,
                              status: t.milestone_status,
                          }
                        : null,
                    status: {
                        id: t.task_status_id,
                        name: t.task_status_name,
                        color_code: t.task_status_color,
                    },
                })),
                recent_activities: recentActivities,
            },
        };
    }

    async refreshViews() {
        await this.repository.refreshMaterializedViews(true);
        return { refreshed_at: new Date().toISOString() };
    }
}

export const dashboardService = new DashboardService();
