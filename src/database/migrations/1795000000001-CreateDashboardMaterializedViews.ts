import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDashboardMaterializedViews1795000000001 implements MigrationInterface {
    name = 'CreateDashboardMaterializedViews1795000000001';

    public async up(q: QueryRunner): Promise<void> {
        // -------------------------------------------------------------------------
        // A.1 MV Executive / Portfolio (Level Workspace & Lintas Workspace)
        // -------------------------------------------------------------------------
        await q.query(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS "mv_dashboard_executive_projects" AS
      WITH task_stats AS (
        SELECT
          t."project_id",
          COUNT(*) FILTER (WHERE t."deleted_at" IS NULL) AS total_tasks,
          COUNT(*) FILTER (
            WHERE t."deleted_at" IS NULL
              AND (
                LOWER(COALESCE(ts."name", '')) LIKE '%done%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
              )
          ) AS completed_tasks,
          COUNT(*) FILTER (
            WHERE t."deleted_at" IS NULL
              AND t."end_date" IS NOT NULL
              AND t."end_date" < CURRENT_TIMESTAMP
              AND NOT (
                LOWER(COALESCE(ts."name", '')) LIKE '%done%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
              )
          ) AS overdue_tasks,
          COALESCE(SUM(t."estimated_hours") FILTER (WHERE t."deleted_at" IS NULL), 0) AS total_estimated_hours,
          COALESCE(SUM(t."estimated_hours") FILTER (
            WHERE t."deleted_at" IS NULL
              AND (
                LOWER(COALESCE(ts."name", '')) LIKE '%done%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
              )
          ), 0) AS completed_estimated_hours
        FROM "tasks" t
        LEFT JOIN "task_status" ts ON ts."id" = t."task_status_id"
        GROUP BY t."project_id"
      ),
      milestone_stats AS (
        SELECT
          m."project_id",
          COUNT(*) FILTER (WHERE m."deleted_at" IS NULL) AS total_milestones,
          COUNT(*) FILTER (
            WHERE m."deleted_at" IS NULL
              AND LOWER(COALESCE(m."status", '')) IN ('completed', 'done', 'closed', 'selesai')
          ) AS completed_milestones,
          COUNT(*) FILTER (
            WHERE m."deleted_at" IS NULL
              AND LOWER(COALESCE(m."status", '')) NOT IN ('completed', 'done', 'closed', 'selesai')
          ) AS open_milestones
        FROM "milestones" m
        GROUP BY m."project_id"
      ),
      workspace_member_counts AS (
        SELECT
          wm."workspace_id",
          COUNT(DISTINCT wm."user_id") AS active_members_count
        FROM "workspace_members" wm
        JOIN "users" u ON u."id" = wm."user_id" AND u."deleted_at" IS NULL AND u."is_active" = TRUE
        WHERE wm."deleted_at" IS NULL
        GROUP BY wm."workspace_id"
      )
      SELECT
        p."workspace_id",
        w."name" AS workspace_name,
        p."id" AS project_id,
        p."name" AS project_name,
        p."key" AS project_key,
        p."start_date",
        p."end_date",
        p."project_status_id",
        COALESCE(ps."name", 'Unknown') AS project_status_name,
        COALESCE(ps."color_code", '#64748B') AS project_status_color,
        COALESCE(ps."sequence_order", 0) AS project_status_order,
        COALESCE(wmc.active_members_count, 0)::INT AS workspace_active_members,
        COALESCE(ms.total_milestones, 0)::INT AS total_milestones,
        COALESCE(ms.completed_milestones, 0)::INT AS completed_milestones,
        COALESCE(ms.open_milestones, 0)::INT AS open_milestones,
        COALESCE(ts.total_tasks, 0)::INT AS total_tasks,
        COALESCE(ts.completed_tasks, 0)::INT AS completed_tasks,
        COALESCE(ts.overdue_tasks, 0)::INT AS overdue_tasks,
        -- Progress dihitung dari bobot estimated_hours jika tersedia, fallback ke rasio task selesai
        CASE
          WHEN COALESCE(ts.total_estimated_hours, 0) > 0
            THEN ROUND(((ts.completed_estimated_hours / ts.total_estimated_hours) * 100)::NUMERIC, 2)
          WHEN COALESCE(ts.total_tasks, 0) > 0
            THEN ROUND(((ts.completed_tasks::NUMERIC / ts.total_tasks::NUMERIC) * 100)::NUMERIC, 2)
          ELSE 0::NUMERIC
        END AS progress_percentage,
        -- Klasifikasi kesehatan proyek: on_track | at_risk | delayed
        CASE
          WHEN (p."end_date" IS NOT NULL AND p."end_date" < CURRENT_DATE AND COALESCE(ts.completed_tasks, 0) < COALESCE(ts.total_tasks, 0))
               OR COALESCE(ts.overdue_tasks, 0) >= 3
            THEN 'delayed'
          WHEN COALESCE(ts.overdue_tasks, 0) > 0
               OR (
                 p."end_date" IS NOT NULL
                 AND p."end_date" <= (CURRENT_DATE + INTERVAL '7 days')
                 AND COALESCE(ts.total_tasks, 0) > 0
                 AND ((ts.completed_tasks::NUMERIC / ts.total_tasks::NUMERIC) * 100) < 75
               )
            THEN 'at_risk'
          ELSE 'on_track'
        END AS health_status
      FROM "projects" p
      JOIN "workspaces" w ON w."id" = p."workspace_id" AND w."deleted_at" IS NULL
      LEFT JOIN "project_status" ps ON ps."id" = p."project_status_id"
      LEFT JOIN task_stats ts ON ts."project_id" = p."id"
      LEFT JOIN milestone_stats ms ON ms."project_id" = p."id"
      LEFT JOIN workspace_member_counts wmc ON wmc."workspace_id" = p."workspace_id"
      WHERE p."deleted_at" IS NULL
    `);

        await q.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_mv_exec_projects_workspace_project"
      ON "mv_dashboard_executive_projects" ("workspace_id", "project_id")
    `);
        await q.query(`
      CREATE INDEX IF NOT EXISTS "idx_mv_exec_projects_workspace_health"
      ON "mv_dashboard_executive_projects" ("workspace_id", "health_status")
    `);
        await q.query(`
      CREATE INDEX IF NOT EXISTS "idx_mv_exec_projects_health_status"
      ON "mv_dashboard_executive_projects" ("health_status")
    `);
        await q.query(`
      CREATE INDEX IF NOT EXISTS "idx_mv_exec_projects_project_status"
      ON "mv_dashboard_executive_projects" ("project_status_id")
    `);

        // -------------------------------------------------------------------------
        // A.2 MV Project Manager (Level Project)
        // -------------------------------------------------------------------------
        await q.query(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS "mv_dashboard_project_manager" AS
      WITH task_completion AS (
        SELECT
          t."id" AS task_id,
          t."project_id",
          t."milestone_id",
          t."task_status_id",
          t."end_date",
          t."estimated_hours",
          (
            LOWER(COALESCE(ts."name", '')) LIKE '%done%'
            OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
            OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
          ) AS is_done,
          EXISTS (
            SELECT 1
            FROM "task_assignees" ta
            WHERE ta."task_id" = t."id" AND ta."deleted_at" IS NULL
          ) AS has_assignee
        FROM "tasks" t
        LEFT JOIN "task_status" ts ON ts."id" = t."task_status_id"
        WHERE t."deleted_at" IS NULL
      ),
      project_kpis AS (
        SELECT
          tc."project_id",
          COUNT(*)::INT AS total_tasks,
          COUNT(*) FILTER (WHERE tc.is_done)::INT AS completed_tasks,
          COUNT(*) FILTER (
            WHERE NOT tc.is_done
              AND tc."end_date" IS NOT NULL
              AND tc."end_date" < CURRENT_TIMESTAMP
          )::INT AS overdue_tasks,
          COUNT(*) FILTER (
            WHERE NOT tc.is_done
              AND NOT tc.has_assignee
          )::INT AS unassigned_tasks
        FROM task_completion tc
        GROUP BY tc."project_id"
      ),
      milestone_kpis AS (
        SELECT
          m."project_id",
          COUNT(*)::INT AS total_milestones,
          COUNT(*) FILTER (
            WHERE LOWER(COALESCE(m."status", '')) IN ('completed', 'done', 'closed', 'selesai')
          )::INT AS completed_milestones
        FROM "milestones" m
        WHERE m."deleted_at" IS NULL
        GROUP BY m."project_id"
      ),
      milestone_task_stats AS (
        SELECT
          m."id" AS milestone_id,
          m."project_id",
          m."title",
          m."description",
          m."status",
          m."created_at",
          MIN(t."start_date") AS start_date,
          MAX(t."end_date") AS end_date,
          COUNT(t."id") FILTER (WHERE t."deleted_at" IS NULL)::INT AS total_tasks,
          COUNT(t."id") FILTER (
            WHERE t."deleted_at" IS NULL
              AND (
                LOWER(COALESCE(ts."name", '')) LIKE '%done%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
              )
          )::INT AS completed_tasks
        FROM "milestones" m
        LEFT JOIN "tasks" t
          ON t."milestone_id" = m."id"
         AND t."deleted_at" IS NULL
        LEFT JOIN "task_status" ts
          ON ts."id" = t."task_status_id"
        WHERE m."deleted_at" IS NULL
        GROUP BY
          m."id",
          m."project_id",
          m."title",
          m."description",
          m."status",
          m."created_at"
      ),
      milestone_timeline AS (
        SELECT
          mts."project_id",
          COALESCE(
            json_agg(
              json_build_object(
                'milestone_id', mts.milestone_id,
                'title', mts.title,
                'description', mts.description,
                'status', mts.status,
                'start_date', mts.start_date,
                'end_date', mts.end_date,
                'total_tasks', mts.total_tasks,
                'completed_tasks', mts.completed_tasks
              )
              ORDER BY mts.start_date NULLS LAST, mts.created_at ASC
            ) FILTER (WHERE mts.milestone_id IS NOT NULL),
            '[]'::json
          ) AS timeline_json
        FROM milestone_task_stats mts
        GROUP BY mts."project_id"
      ),
      task_status_dist AS (
        SELECT
          t."project_id",
          ts."id" AS status_id,
          ts."name" AS status_name,
          ts."color_code",
          ts."sequence_order",
          COUNT(t."id")::INT AS task_count
        FROM "task_status" ts
        LEFT JOIN "tasks" t
          ON t."task_status_id" = ts."id"
         AND t."deleted_at" IS NULL
        WHERE t."project_id" IS NOT NULL
        GROUP BY t."project_id", ts."id", ts."name", ts."color_code", ts."sequence_order"
      ),
      project_status_agg AS (
        SELECT
          tsd."project_id",
          COALESCE(
            json_agg(
              json_build_object(
                'status_id', tsd.status_id,
                'status_name', tsd.status_name,
                'color_code', tsd.color_code,
                'sequence_order', tsd.sequence_order,
                'task_count', tsd.task_count
              )
              ORDER BY tsd.sequence_order ASC, tsd.status_name ASC
            ) FILTER (WHERE tsd.status_id IS NOT NULL),
            '[]'::json
          ) AS task_status_distribution
        FROM task_status_dist tsd
        GROUP BY tsd."project_id"
      ),
      member_task_stats AS (
        SELECT
          pm."project_id",
          pm."user_id",
          u."name",
          u."email",
          u."avatar_url",
          pm."person_in_charge",
          COUNT(DISTINCT t."id") FILTER (WHERE t."id" IS NOT NULL)::INT AS assigned_tasks,
          COUNT(DISTINCT t."id") FILTER (
            WHERE t."id" IS NOT NULL
              AND NOT (
                LOWER(COALESCE(ts."name", '')) LIKE '%done%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
              )
          )::INT AS active_tasks,
          COUNT(DISTINCT t."id") FILTER (
            WHERE t."id" IS NOT NULL
              AND (
                LOWER(COALESCE(ts."name", '')) LIKE '%done%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
              )
          )::INT AS completed_tasks,
          COUNT(DISTINCT t."id") FILTER (
            WHERE t."id" IS NOT NULL
              AND t."end_date" IS NOT NULL
              AND t."end_date" < CURRENT_TIMESTAMP
              AND NOT (
                LOWER(COALESCE(ts."name", '')) LIKE '%done%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
                OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
              )
          )::INT AS overdue_tasks,
          COALESCE(SUM(DISTINCT t."estimated_hours") FILTER (WHERE t."id" IS NOT NULL), 0) AS estimated_hours,
          COALESCE(
            (
              SELECT COALESCE(SUM(
                EXTRACT(EPOCH FROM (tsched."end_time" - tsched."start_time")) / 3600.0
              ), 0)
              FROM "task_schedulers" tsched
              JOIN "tasks" t2 ON t2."id" = tsched."task_id"
              WHERE t2."project_id" = pm."project_id"
                AND tsched."user_id" = pm."user_id"
                AND tsched."deleted_at" IS NULL
            ),
            0
          ) AS scheduled_hours
        FROM "project_members" pm
        JOIN "users" u ON u."id" = pm."user_id" AND u."deleted_at" IS NULL
        LEFT JOIN "task_assignees" ta
          ON ta."user_id" = pm."user_id"
         AND ta."deleted_at" IS NULL
        LEFT JOIN "tasks" t
          ON t."id" = ta."task_id"
         AND t."project_id" = pm."project_id"
         AND t."deleted_at" IS NULL
        LEFT JOIN "task_status" ts ON ts."id" = t."task_status_id"
        WHERE pm."deleted_at" IS NULL
        GROUP BY
          pm."project_id",
          pm."user_id",
          u."name",
          u."email",
          u."avatar_url",
          pm."person_in_charge"
      ),
      member_workload_agg AS (
        SELECT
          mts."project_id",
          COALESCE(
            json_agg(
              json_build_object(
                'user_id', mts.user_id,
                'name', mts.name,
                'email', mts.email,
                'avatar_url', mts.avatar_url,
                'person_in_charge', mts.person_in_charge,
                'assigned_tasks', mts.assigned_tasks,
                'active_tasks', mts.active_tasks,
                'completed_tasks', mts.completed_tasks,
                'overdue_tasks', mts.overdue_tasks,
                'estimated_hours', mts.estimated_hours,
                'scheduled_hours', mts.scheduled_hours
              )
              ORDER BY mts.name ASC
            ) FILTER (WHERE mts.user_id IS NOT NULL),
            '[]'::json
          ) AS member_workloads
        FROM member_task_stats mts
        GROUP BY mts."project_id"
      )
      SELECT
        p."id" AS project_id,
        p."workspace_id",
        w."name" AS workspace_name,
        p."name" AS project_name,
        p."key" AS project_key,
        COALESCE(mk.total_milestones, 0)::INT AS total_milestones,
        COALESCE(mk.completed_milestones, 0)::INT AS completed_milestones,
        CASE
          WHEN COALESCE(mk.total_milestones, 0) > 0
            THEN ROUND(((mk.completed_milestones::NUMERIC / mk.total_milestones::NUMERIC) * 100)::NUMERIC, 2)
          ELSE 0::NUMERIC
        END AS milestone_completion_rate,
        COALESCE(pk.total_tasks, 0)::INT AS total_tasks,
        COALESCE(pk.completed_tasks, 0)::INT AS completed_tasks,
        CASE
          WHEN COALESCE(pk.total_tasks, 0) > 0
            THEN ROUND(((pk.completed_tasks::NUMERIC / pk.total_tasks::NUMERIC) * 100)::NUMERIC, 2)
          ELSE 0::NUMERIC
        END AS task_completion_rate,
        COALESCE(pk.overdue_tasks, 0)::INT AS overdue_tasks,
        COALESCE(pk.unassigned_tasks, 0)::INT AS unassigned_tasks,
        COALESCE(mt.timeline_json, '[]'::json) AS milestone_timeline,
        COALESCE(psa.task_status_distribution, '[]'::json) AS task_status_distribution,
        COALESCE(mwa.member_workloads, '[]'::json) AS member_workloads
      FROM "projects" p
      JOIN "workspaces" w ON w."id" = p."workspace_id" AND w."deleted_at" IS NULL
      LEFT JOIN project_kpis pk ON pk."project_id" = p."id"
      LEFT JOIN milestone_kpis mk ON mk."project_id" = p."id"
      LEFT JOIN milestone_timeline mt ON mt."project_id" = p."id"
      LEFT JOIN project_status_agg psa ON psa."project_id" = p."id"
      LEFT JOIN member_workload_agg mwa ON mwa."project_id" = p."id"
      WHERE p."deleted_at" IS NULL
    `);

        await q.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_mv_pm_project_id"
      ON "mv_dashboard_project_manager" ("project_id")
    `);
        await q.query(`
      CREATE INDEX IF NOT EXISTS "idx_mv_pm_workspace_id"
      ON "mv_dashboard_project_manager" ("workspace_id")
    `);

        // -------------------------------------------------------------------------
        // A.3 MV My Work / Member (Level User / Member)
        // -------------------------------------------------------------------------
        await q.query(`
      CREATE MATERIALIZED VIEW IF NOT EXISTS "mv_dashboard_work_members" AS
WITH member_active_projects AS (
  SELECT
    pm."user_id",
    p."workspace_id",
    COUNT(DISTINCT pm."project_id")::INT AS active_projects_count
  FROM "project_members" pm
  JOIN "projects" p
    ON p."id" = pm."project_id"
   AND p."deleted_at" IS NULL
  WHERE pm."deleted_at" IS NULL
  GROUP BY pm."user_id", p."workspace_id"
),
base_tasks AS (
  SELECT
    ta."user_id",
    p."workspace_id",
    t."id" AS task_id,
    t."task_key",
    t."title" AS task_title,
    t."priority",
    t."start_date",
    t."end_date",
    t."updated_at" AS task_updated_at,
    t."project_id",
    p."name" AS project_name,
    p."key" AS project_key,
    t."milestone_id",
    COALESCE(m."title", 'Tanpa Milestone') AS milestone_title,
    COALESCE(m."status", 'open') AS milestone_status,
    t."task_status_id",
    COALESCE(ts."name", 'To Do') AS task_status_name,
    COALESCE(ts."color_code", '#94A3B8') AS task_status_color,
    COALESCE(map.active_projects_count, 0)::INT AS active_projects_count,
    (
      LOWER(COALESCE(ts."name", '')) LIKE '%done%'
      OR LOWER(COALESCE(ts."name", '')) LIKE '%complete%'
      OR LOWER(COALESCE(ts."name", '')) LIKE '%selesai%'
    ) AS is_done,
    (t."end_date" AT TIME ZONE 'Asia/Jakarta')::DATE AS due_date_jkt,
    ((CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::DATE) AS today_jkt
  FROM "task_assignees" ta
  JOIN "tasks" t
    ON t."id" = ta."task_id"
   AND t."deleted_at" IS NULL
  JOIN "projects" p
    ON p."id" = t."project_id"
   AND p."deleted_at" IS NULL
  LEFT JOIN "milestones" m
    ON m."id" = t."milestone_id"
   AND m."deleted_at" IS NULL
  LEFT JOIN "task_status" ts
    ON ts."id" = t."task_status_id"
  LEFT JOIN member_active_projects map
    ON map."user_id" = ta."user_id"
   AND map."workspace_id" = p."workspace_id"
  WHERE ta."deleted_at" IS NULL
)
SELECT
  bt."user_id",
  bt."workspace_id",
  bt."task_id",
  bt."task_key",
  bt."task_title",
  bt."priority",
  bt."start_date",
  bt."end_date",
  bt."task_updated_at",
  bt."project_id",
  bt."project_name",
  bt."project_key",
  bt."milestone_id",
  bt."milestone_title",
  bt."milestone_status",
  bt."task_status_id",
  bt."task_status_name",
  bt."task_status_color",
  bt."active_projects_count",
  bt."is_done",
  (
    NOT bt."is_done"
    AND bt."due_date_jkt" IS NOT NULL
    AND bt."due_date_jkt" = bt."today_jkt"
  ) AS is_due_today,
  (
    NOT bt."is_done"
    AND bt."due_date_jkt" IS NOT NULL
    AND bt."due_date_jkt" >= date_trunc('week', bt."today_jkt")::DATE
    AND bt."due_date_jkt" < (date_trunc('week', bt."today_jkt")::DATE + INTERVAL '7 days')
  ) AS is_due_this_week,
  (
    NOT bt."is_done"
    AND bt."due_date_jkt" IS NOT NULL
    AND bt."due_date_jkt" < bt."today_jkt"
  ) AS is_overdue,
  (
    CASE
      WHEN NOT bt."is_done" AND bt."due_date_jkt" IS NOT NULL AND bt."due_date_jkt" < bt."today_jkt" THEN 100
      WHEN NOT bt."is_done" AND bt."due_date_jkt" IS NOT NULL AND bt."due_date_jkt" = bt."today_jkt" THEN 80
      ELSE 0
    END
    +
    CASE LOWER(COALESCE(bt."priority", 'medium'))
      WHEN 'urgent' THEN 50
      WHEN 'critical' THEN 50
      WHEN 'high' THEN 30
      WHEN 'medium' THEN 15
      ELSE 5
    END
  )::INT AS priority_score
FROM base_tasks bt;
    `);

        await q.query(`CREATE INDEX IF NOT EXISTS "idx_mv_work_members_user_project_status"
ON "mv_dashboard_work_members" ("user_id", "project_id", "task_status_id");`);

        await q.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_mv_work_members_user_task"
      ON "mv_dashboard_work_members" ("user_id", "task_id")
    `);
        await q.query(`
      CREATE INDEX IF NOT EXISTS "idx_mv_work_members_user_workspace"
      ON "mv_dashboard_work_members" ("user_id", "workspace_id", "priority_score" DESC)
    `);
    }

    public async down(q: QueryRunner): Promise<void> {
        await q.query(`DROP MATERIALIZED VIEW IF EXISTS "mv_dashboard_work_members"`);
        await q.query(`DROP MATERIALIZED VIEW IF EXISTS "mv_dashboard_project_manager"`);
        await q.query(`DROP MATERIALIZED VIEW IF EXISTS "mv_dashboard_executive_projects"`);
    }
}
