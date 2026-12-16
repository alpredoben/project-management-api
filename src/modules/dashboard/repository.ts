import { DataSource } from 'typeorm';
import { OpenDataSource } from '../../database/data-source';
import {
    DueFilter,
    ExecutiveDashboardQuery,
    ProjectManagerDashboardQuery,
    WorkMemberDashboardQuery,
} from './dto';

export interface ExecutiveProjectRow {
    workspace_id: string;
    workspace_name: string;
    project_id: string;
    project_name: string;
    project_key: string;
    start_date: string | null;
    end_date: string | null;
    project_status_id: string | null;
    project_status_name: string;
    project_status_color: string;
    project_status_order: number;
    workspace_active_members: number;
    total_milestones: number;
    completed_milestones: number;
    open_milestones: number;
    total_tasks: number;
    completed_tasks: number;
    overdue_tasks: number;
    progress_percentage: number;
    health_status: 'on_track' | 'at_risk' | 'delayed';
}

export interface OverdueMilestoneProjectRow {
    project_id: string;
    project_name: string;
    project_key: string;
    milestone_id: string;
    milestone_title: string;
    milestone_status: string;
    nearest_due_date: string | null;
    overdue_tasks_count: number;
}

export interface ProjectManagerRow {
    project_id: string;
    workspace_id: string;
    workspace_name?: string;
    project_name: string;
    project_key: string;
    total_milestones: number;
    completed_milestones: number;
    milestone_completion_rate: number;
    total_tasks: number;
    completed_tasks: number;
    task_completion_rate: number;
    overdue_tasks: number;
    unassigned_tasks: number;
    milestone_timeline: any[];
    task_status_distribution: any[];
    member_workloads: any[];
}

export interface WorkMemberTaskRow {
    user_id: string;
    workspace_id: string;
    task_id: string;
    task_key: string;
    task_title: string;
    priority: string;
    start_date: string | null;
    end_date: string | null;
    task_updated_at: string;
    project_id: string;
    project_name: string;
    project_key: string;
    milestone_id: string | null;
    milestone_title: string;
    milestone_status: string;
    task_status_id: string | null;
    task_status_name: string;
    task_status_color: string;
    active_projects_count: number;
    is_done: boolean;
    is_due_today: boolean;
    is_due_this_week: boolean;
    is_overdue: boolean;
    priority_score: number;
}

export interface RecentTaskActivityRow {
    id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    metadata: Record<string, unknown> | null;
    created_at: string;
    actor_id: string | null;
    actor_name: string | null;
    actor_avatar_url: string | null;
}

export class DashboardRepository {
    private readonly ds: DataSource;

    constructor() {
        this.ds = OpenDataSource;
    }

    async isWorkspaceMember(workspaceId: string, userId: string): Promise<boolean> {
        const rows: Array<{ exists: boolean }> = await this.ds.query(
            `
      SELECT EXISTS (
        SELECT 1
        FROM "workspace_members" wm
        WHERE wm."workspace_id" = $1
          AND wm."user_id" = $2
          AND wm."deleted_at" IS NULL
      ) AS "exists"
      `,
            [workspaceId, userId],
        );
        return Boolean(rows[0]?.exists);
    }

    async isProjectMember(projectId: string, userId: string): Promise<boolean> {
        const rows: Array<{ exists: boolean }> = await this.ds.query(
            `
      SELECT EXISTS (
        SELECT 1
        FROM "project_members" pm
        WHERE pm."project_id" = $1
          AND pm."user_id" = $2
          AND pm."deleted_at" IS NULL
      ) AS "exists"
      `,
            [projectId, userId],
        );
        return Boolean(rows[0]?.exists);
    }

    async getExecutiveProjects(query: ExecutiveDashboardQuery): Promise<ExecutiveProjectRow[]> {
        const params: unknown[] = [];
        const conditions: string[] = [];

        if (query.workspaceId) {
            params.push(query.workspaceId);
            conditions.push(`mv."workspace_id" = $${params.length}`);
        }

        if (query.healthStatus && query.healthStatus !== 'all') {
            params.push(query.healthStatus);
            conditions.push(`mv."health_status" = $${params.length}`);
        }

        if (query.projectStatusId) {
            params.push(query.projectStatusId);
            conditions.push(`mv."project_status_id" = $${params.length}`);
        }

        if (query.search) {
            params.push(`%${query.search}%`);
            const idx = params.length;
            conditions.push(
                `(LOWER(mv."project_name") LIKE LOWER($${idx}) OR LOWER(mv."project_key") LIKE LOWER($${idx}) OR LOWER(mv."workspace_name") LIKE LOWER($${idx}))`,
            );
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        return this.ds.query(
            `
      SELECT *
      FROM "mv_dashboard_executive_projects" mv
      ${whereClause}
      ORDER BY mv."project_status_order" ASC, mv."project_name" ASC
      `,
            params,
        );
    }

    async getOverdueMilestoneProjects(workspaceId?: string): Promise<OverdueMilestoneProjectRow[]> {
        const params: unknown[] = [];
        const workspaceClause = workspaceId
            ? (() => {
                  params.push(workspaceId);
                  return `AND p."workspace_id" = $${params.length}`;
              })()
            : '';

        return this.ds.query(
            `
      SELECT
        p."id" AS project_id,
        p."name" AS project_name,
        p."key" AS project_key,
        m."id" AS milestone_id,
        m."title" AS milestone_title,
        m."status" AS milestone_status,
        MIN(t."end_date") AS nearest_due_date,
        COUNT(t."id")::INT AS overdue_tasks_count
      FROM "milestones" m
      JOIN "projects" p ON p."id" = m."project_id" AND p."deleted_at" IS NULL
      JOIN "tasks" t
        ON t."milestone_id" = m."id"
       AND t."deleted_at" IS NULL
       AND t."end_date" IS NOT NULL
       AND t."end_date" < CURRENT_TIMESTAMP
      LEFT JOIN "task_status" ts ON ts."id" = t."task_status_id"
      WHERE m."deleted_at" IS NULL
        ${workspaceClause}
        AND LOWER(COALESCE(m."status", '')) NOT IN ('completed', 'done', 'closed', 'selesai')
        AND NOT (
          LOWER(COALESCE(ts."name", '')) LIKE '%done%'
          OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
          OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
        )
      GROUP BY p."id", p."name", p."key", m."id", m."title", m."status"
      ORDER BY MIN(t."end_date") ASC, overdue_tasks_count DESC
      LIMIT 10
      `,
            params,
        );
    }

    async getProjectManagerDashboard(
        query: ProjectManagerDashboardQuery,
    ): Promise<ProjectManagerRow[]> {
        const params: unknown[] = [];
        const conditions: string[] = [];

        if (query.projectId) {
            params.push(query.projectId);
            conditions.push(`"project_id" = $${params.length}`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const rows: ProjectManagerRow[] = await this.ds.query(
            `
      SELECT *
      FROM "mv_dashboard_project_manager"
      ${whereClause}
      ORDER BY "project_name" ASC
      `,
            params,
        );

        return rows.map((base) => {
            let timeline = Array.isArray(base.milestone_timeline) ? base.milestone_timeline : [];
            if (query.milestoneId) {
                timeline = timeline.filter((item: any) => item?.milestone_id === query.milestoneId);
            }

            let workloads = Array.isArray(base.member_workloads) ? base.member_workloads : [];
            if (query.memberId) {
                workloads = workloads.filter((item: any) => item?.user_id === query.memberId);
            }

            return {
                ...base,
                milestone_timeline: timeline,
                member_workloads: workloads,
            };
        });
    }

    async getWorkMemberTasks(query: WorkMemberDashboardQuery): Promise<WorkMemberTaskRow[]> {
        const params: unknown[] = [];
        const conditions: string[] = [];

        if (query.userId) {
            params.push(query.userId);
            conditions.push(`mv."user_id" = $${params.length}`);
        }

        if (query.workspaceId) {
            params.push(query.workspaceId);
            conditions.push(`mv."workspace_id" = $${params.length}`);
        }

        if (query.projectId) {
            params.push(query.projectId);
            conditions.push(`mv."project_id" = $${params.length}`);
        }

        if (query.statusId) {
            params.push(query.statusId);
            conditions.push(`mv."task_status_id" = $${params.length}`);
        }

        const dueFilter: DueFilter = query.dueFilter ?? 'all';
        if (dueFilter === 'today') {
            conditions.push(`mv."is_due_today" = TRUE`);
        } else if (dueFilter === 'this_week') {
            conditions.push(`mv."is_due_this_week" = TRUE`);
        } else if (dueFilter === 'overdue') {
            conditions.push(`mv."is_overdue" = TRUE`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const sqlQuery = `
            SELECT *
            FROM "mv_dashboard_work_members" mv
            ${whereClause}
            ORDER BY mv."priority_score" DESC, mv."end_date" ASC NULLS LAST, mv."task_updated_at" DESC
         `;

        console.log(`SQL Query : ${sqlQuery}`);

        return this.ds.query(sqlQuery, params);
    }

    async getRecentTaskActivities(
        userId: string,
        workspaceId?: string,
        limit = 15,
    ): Promise<RecentTaskActivityRow[]> {
        const params: unknown[] = [userId, limit];
        const workspaceClause = workspaceId ? `AND al."workspace_id" = $3` : '';
        if (workspaceId) {
            params.push(workspaceId);
        }

        return this.ds.query(
            `
      SELECT
        al."id",
        al."action",
        al."entity_type",
        al."entity_id",
        al."metadata",
        al."created_at",
        u."id" AS actor_id,
        u."name" AS actor_name,
        u."avatar_url" AS actor_avatar_url
      FROM "activity_logs" al
      LEFT JOIN "users" u ON u."id" = al."user_id"
      WHERE al."deleted_at" IS NULL
        AND al."entity_type" = 'task'
        AND al."entity_id" IN (
          SELECT DISTINCT ta."task_id"
          FROM "task_assignees" ta
          WHERE ta."user_id" = $1
            AND ta."deleted_at" IS NULL
        )
        ${workspaceClause}
      ORDER BY al."created_at" DESC
      LIMIT $2
      `,
            params,
        );
    }

    async refreshMaterializedViews(concurrently = true): Promise<void> {
        const mode = concurrently ? 'CONCURRENTLY' : '';
        await this.ds.query(`REFRESH MATERIALIZED VIEW ${mode} "mv_dashboard_executive_projects"`);
        await this.ds.query(`REFRESH MATERIALIZED VIEW ${mode} "mv_dashboard_project_manager"`);
        await this.ds.query(`REFRESH MATERIALIZED VIEW ${mode} "mv_dashboard_work_members"`);
    }
}
