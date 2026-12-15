import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Skema final (hasil penggabungan 5 migration):
 *  - 1700000000001-CreateInitialSchema
 *  - 1760000000002-AddAuthenticationFields
 *  - 1770000000003-AlignUserAccountColumns
 *  - 1780000000004-AddTaskVersionAndStatusHistory
 *  - 1790000000000-AddScopedAccessControl
 *
 * Aturan akses:
 *  - Masuk workspace          : member aktif workspace_members
 *  - Lihat project            : member aktif project_members (harus member workspace)
 *  - Lihat SEMUA task project : cukup member project
 *  - Ubah task                : assignee task, person_in_charge, atau role manager (dicek di service)
 *  - Assignee ⊂ Project member ⊂ Workspace member, dijaga trigger di database.
 *
 * PENTING: migration ini untuk database BARU (kosong). Untuk database yang sudah
 * menjalankan migration lama, jangan dijalankan langsung (lihat catatan di bawah file).
 */

// Kolom audit standar + soft delete, dipakai hampir semua tabel
const AUDIT = `
        "created_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        "created_by" UUID,
        "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        "updated_by" UUID,
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "deleted_by" UUID`;

export class CreateMigrationSchema1700000000001 implements MigrationInterface {
    name = 'CreateMigrationSchema1700000000001';

    public async up(q: QueryRunner): Promise<void> {
        await q.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

        // ==========================================
        // 1. USERS, ROLES, PERMISSIONS
        // ==========================================

        await q.query(`
      CREATE TABLE "users" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(150) NOT NULL,
        "email" VARCHAR(150) UNIQUE NOT NULL,
        "nip" VARCHAR(50),
        "phone_number" VARCHAR(150),
        "password" VARCHAR(255) NOT NULL,
        "avatar_url" TEXT,
        "is_active" BOOLEAN DEFAULT TRUE,
        "is_email_verified" BOOLEAN NOT NULL DEFAULT TRUE,
        "email_verification_token" VARCHAR(64),
        "email_verification_expires_at" TIMESTAMP WITH TIME ZONE,
        "password_reset_token" VARCHAR(64),
        "password_reset_expires_at" TIMESTAMP WITH TIME ZONE,
        "refresh_token" VARCHAR(64),
        "refresh_token_expires_at" TIMESTAMP WITH TIME ZONE,
        "last_login_at" TIMESTAMP WITH TIME ZONE,${AUDIT}
      )
    `);

        // scope: 'global' (admin sistem), 'workspace', atau 'project'
        await q.query(`
      CREATE TABLE "roles" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(150) UNIQUE NOT NULL,
        "slug" VARCHAR(150) UNIQUE NOT NULL,
        "scope" VARCHAR(20) NOT NULL DEFAULT 'global',
        "description" TEXT,${AUDIT},
        CONSTRAINT "chk_roles_scope" CHECK ("scope" IN ('global','workspace','project'))
      )
    `);

        await q.query(`
      CREATE TABLE "positions" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(150) NOT NULL,
        "slug" VARCHAR(150) NOT NULL,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "permissions" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(100) UNIQUE NOT NULL,
        "module" VARCHAR(50) NOT NULL,
        "description" TEXT,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "role_permissions" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "role_id" UUID NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE,
        "permission_id" UUID NOT NULL REFERENCES "permissions"("id") ON DELETE CASCADE,${AUDIT},
        UNIQUE ("role_id", "permission_id")
      )
    `);

        // Role GLOBAL milik user (mis. super admin). Role workspace/project ada di tabel member.
        await q.query(`
      CREATE TABLE "user_roles" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "role_id" UUID NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE,${AUDIT},
        UNIQUE ("user_id", "role_id")
      )
    `);

        // ==========================================
        // 2. MASTER DATA
        // ==========================================

        await q.query(`
      CREATE TABLE "project_types" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(100) NOT NULL,
        "description" TEXT,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "project_status" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(100) NOT NULL,
        "color_code" VARCHAR(7) DEFAULT '#FFFFFF',
        "sequence_order" INT DEFAULT 0,
        "description" TEXT DEFAULT NULL,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "task_types" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(100) NOT NULL,
        "description" TEXT DEFAULT NULL,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "task_status" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(100) NOT NULL,
        "color_code" VARCHAR(7) DEFAULT '#FFFFFF',
        "sequence_order" INT DEFAULT 0,
        "description" TEXT DEFAULT NULL,${AUDIT}
      )
    `);

        // ==========================================
        // 3. WORKSPACE & PROJECT
        // ==========================================

        await q.query(`
      CREATE TABLE "workspaces" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" VARCHAR(150) NOT NULL,
        "slug" VARCHAR(150) NOT NULL,
        "logo_url" TEXT,${AUDIT}
      )
    `);

        // position_id = jabatan (informasi), role_id = hak akses di level workspace
        await q.query(`
      CREATE TABLE "workspace_members" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspace_id" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "position_id" UUID REFERENCES "positions"("id") ON DELETE SET NULL,
        "role_id" UUID REFERENCES "roles"("id") ON DELETE SET NULL,
        "joined_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "projects" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspace_id" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
        "project_type_id" UUID REFERENCES "project_types"("id") ON DELETE SET NULL,
        "project_status_id" UUID REFERENCES "project_status"("id") ON DELETE SET NULL,
        "name" VARCHAR(150) NOT NULL,
        "key" VARCHAR(20) NOT NULL,
        "description" TEXT,
        "start_date" DATE,
        "end_date" DATE,${AUDIT}
      )
    `);

        // role_id = hak akses di level project (NULL = member biasa)
        await q.query(`
      CREATE TABLE "project_members" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "role_id" UUID REFERENCES "roles"("id") ON DELETE SET NULL,
        "person_in_charge" BOOLEAN DEFAULT FALSE,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "project_attachments" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "project_id" UUID REFERENCES "projects"("id") ON DELETE CASCADE,
        "description" TEXT NULL DEFAULT NULL,
        "file_name" VARCHAR(255) NOT NULL,
        "file_url" TEXT NOT NULL,
        "file_size" BIGINT DEFAULT NULL,
        "file_type" VARCHAR(100),
        "uploaded_by" UUID REFERENCES "users"("id") ON DELETE SET NULL,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "milestones" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "project_id" UUID REFERENCES "projects"("id") ON DELETE CASCADE,
        "title" VARCHAR(150) NOT NULL,
        "description" TEXT,
        "status" VARCHAR(50) DEFAULT 'open',${AUDIT}
      )
    `);

        // ==========================================
        // 4. TASK & SCHEDULER
        // ==========================================

        // version = optimistic locking
        await q.query(`
      CREATE TABLE "tasks" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
        "milestone_id" UUID REFERENCES "milestones"("id") ON DELETE SET NULL,
        "task_type_id" UUID REFERENCES "task_types"("id") ON DELETE SET NULL,
        "task_status_id" UUID REFERENCES "task_status"("id") ON DELETE SET NULL,
        "task_key" VARCHAR(50) NOT NULL,
        "title" VARCHAR(255) NOT NULL,
        "description" TEXT,
        "priority" VARCHAR(50) DEFAULT 'medium',
        "estimated_hours" NUMERIC(5,2) DEFAULT 0.00,
        "start_date" TIMESTAMP WITH TIME ZONE,
        "end_date" TIMESTAMP WITH TIME ZONE,
        "mom_number" VARCHAR(100),
        "mom_date" DATE,
        "version" INTEGER NOT NULL DEFAULT 1,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "task_status_histories" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "task_id" UUID NOT NULL REFERENCES "tasks"("id") ON DELETE CASCADE,
        "from_status_id" UUID REFERENCES "task_status"("id") ON DELETE SET NULL,
        "to_status_id" UUID REFERENCES "task_status"("id") ON DELETE SET NULL,
        "changed_by" UUID,
        "changed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "idempotency_key" VARCHAR(64)
      )
    `);

        await q.query(`
      CREATE TABLE "task_assignees" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "task_id" UUID NOT NULL REFERENCES "tasks"("id") ON DELETE CASCADE,
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "assigned_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "task_schedulers" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "task_id" UUID REFERENCES "tasks"("id") ON DELETE CASCADE,
        "user_id" UUID REFERENCES "users"("id") ON DELETE CASCADE,
        "start_time" TIMESTAMP WITH TIME ZONE NOT NULL,
        "end_time" TIMESTAMP WITH TIME ZONE NOT NULL,
        "actual_hours" NUMERIC(5,2) DEFAULT 0.00,
        "status" VARCHAR(50) DEFAULT 'scheduled',
        "notes" TEXT,${AUDIT}
      )
    `);

        // ==========================================
        // 5. KOLABORASI
        // ==========================================

        await q.query(`
      CREATE TABLE "task_attachments" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "task_id" UUID REFERENCES "tasks"("id") ON DELETE CASCADE,
        "description" TEXT NULL DEFAULT NULL,
        "file_name" VARCHAR(255) NOT NULL,
        "file_url" TEXT NOT NULL,
        "file_size" BIGINT DEFAULT NULL,
        "file_type" VARCHAR(100),
        "uploaded_by" UUID REFERENCES "users"("id") ON DELETE SET NULL,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "task_comments" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "task_id" UUID REFERENCES "tasks"("id") ON DELETE CASCADE,
        "parent_comment_id" UUID REFERENCES "task_comments"("id") ON DELETE CASCADE,
        "user_id" UUID REFERENCES "users"("id") ON DELETE CASCADE,
        "content" TEXT NOT NULL,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "task_likes" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "task_id" UUID REFERENCES "tasks"("id") ON DELETE CASCADE,
        "user_id" UUID REFERENCES "users"("id") ON DELETE CASCADE,${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "comment_likes" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "comment_id" UUID REFERENCES "task_comments"("id") ON DELETE CASCADE,
        "user_id" UUID REFERENCES "users"("id") ON DELETE CASCADE,${AUDIT}
      )
    `);

        // ==========================================
        // 6. LOG & NOTIFIKASI
        // ==========================================

        await q.query(`
      CREATE TABLE "activity_logs" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspace_id" UUID REFERENCES "workspaces"("id") ON DELETE CASCADE,
        "user_id" UUID REFERENCES "users"("id") ON DELETE SET NULL,
        "action" VARCHAR(100) NOT NULL,
        "entity_type" VARCHAR(50) NOT NULL,
        "entity_id" UUID NOT NULL,
        "metadata" JSONB,
        "ip_address" VARCHAR(45),${AUDIT}
      )
    `);

        await q.query(`
      CREATE TABLE "notifications" (
        "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        "user_id" UUID REFERENCES "users"("id") ON DELETE CASCADE,
        "title" VARCHAR(150) NOT NULL,
        "message" TEXT NOT NULL,
        "type" VARCHAR(50) NOT NULL,
        "reference_id" UUID,
        "is_read" BOOLEAN DEFAULT FALSE,
        "read_at" TIMESTAMP WITH TIME ZONE,${AUDIT}
      )
    `);

        // ==========================================
        // 7. INDEX
        // ==========================================

        // --- users ---
        await q.query(`CREATE INDEX "idx_users_is_active" ON "users"("is_active")`);
        await q.query(
            `CREATE INDEX "idx_users_deleted_at" ON "users"("deleted_at") WHERE "deleted_at" IS NULL`,
        );
        await q.query(
            `CREATE UNIQUE INDEX "idx_users_nip_unique" ON "users"("nip") WHERE "nip" IS NOT NULL`,
        );
        await q.query(
            `CREATE INDEX "idx_users_email_verification_token" ON "users"("email_verification_token") WHERE "email_verification_token" IS NOT NULL`,
        );
        await q.query(
            `CREATE INDEX "idx_users_password_reset_token" ON "users"("password_reset_token") WHERE "password_reset_token" IS NOT NULL`,
        );

        // --- RBAC ---
        await q.query(`CREATE INDEX "idx_permissions_module" ON "permissions"("module")`);
        await q.query(
            `CREATE INDEX "idx_role_permissions_role_id" ON "role_permissions"("role_id")`,
        );
        await q.query(
            `CREATE INDEX "idx_role_permissions_permission_id" ON "role_permissions"("permission_id")`,
        );
        await q.query(`CREATE INDEX "idx_user_roles_user_id" ON "user_roles"("user_id")`);
        await q.query(`CREATE INDEX "idx_user_roles_role_id" ON "user_roles"("role_id")`);

        // --- master data ---
        await q.query(
            `CREATE INDEX "idx_project_status_order" ON "project_status"("sequence_order")`,
        );
        await q.query(`CREATE INDEX "idx_task_status_order" ON "task_status"("sequence_order")`);

        // --- workspace ---
        await q.query(`CREATE INDEX "idx_workspaces_slug" ON "workspaces"("slug")`);
        // Satu user hanya boleh satu keanggotaan aktif per workspace (soft-delete aware)
        await q.query(
            `CREATE UNIQUE INDEX "uq_workspace_members_active" ON "workspace_members"("workspace_id","user_id") WHERE "deleted_at" IS NULL`,
        );
        // "Workspace apa saja milik user ini?"
        await q.query(
            `CREATE INDEX "idx_workspace_members_user_active" ON "workspace_members"("user_id","workspace_id") WHERE "deleted_at" IS NULL`,
        );
        await q.query(
            `CREATE INDEX "idx_workspace_members_position_id" ON "workspace_members"("position_id")`,
        );

        // --- project ---
        await q.query(`CREATE INDEX "idx_projects_workspace_id" ON "projects"("workspace_id")`);
        await q.query(`CREATE INDEX "idx_projects_status_id" ON "projects"("project_status_id")`);
        await q.query(`CREATE INDEX "idx_projects_key" ON "projects"("key")`);
        await q.query(
            `CREATE UNIQUE INDEX "uq_project_members_active" ON "project_members"("project_id","user_id") WHERE "deleted_at" IS NULL`,
        );
        // "Project apa saja milik user ini?"
        await q.query(
            `CREATE INDEX "idx_project_members_user_active" ON "project_members"("user_id","project_id") WHERE "deleted_at" IS NULL`,
        );
        await q.query(
            `CREATE INDEX "idx_project_attachments_project_id" ON "project_attachments"("project_id")`,
        );
        await q.query(`CREATE INDEX "idx_milestones_project_id" ON "milestones"("project_id")`);

        // --- task ---
        // (project_id, task_status_id) juga melayani query yang hanya memakai project_id
        await q.query(
            `CREATE INDEX "idx_tasks_project_status" ON "tasks"("project_id","task_status_id")`,
        );
        await q.query(`CREATE INDEX "idx_tasks_milestone_id" ON "tasks"("milestone_id")`);
        await q.query(`CREATE INDEX "idx_tasks_status_id" ON "tasks"("task_status_id")`);
        await q.query(`CREATE INDEX "idx_tasks_task_key" ON "tasks"("task_key")`);
        await q.query(
            `CREATE INDEX "idx_task_status_histories_task" ON "task_status_histories"("task_id","changed_at")`,
        );
        await q.query(
            `CREATE UNIQUE INDEX "idx_task_status_histories_idem" ON "task_status_histories"("task_id","idempotency_key") WHERE "idempotency_key" IS NOT NULL`,
        );
        await q.query(
            `CREATE UNIQUE INDEX "uq_task_assignees_active" ON "task_assignees"("task_id","user_id") WHERE "deleted_at" IS NULL`,
        );
        // "Task apa saja yang ditugaskan ke user ini?"
        await q.query(
            `CREATE INDEX "idx_task_assignees_user_active" ON "task_assignees"("user_id","task_id") WHERE "deleted_at" IS NULL`,
        );
        await q.query(`CREATE INDEX "idx_task_schedulers_task_id" ON "task_schedulers"("task_id")`);
        await q.query(`CREATE INDEX "idx_task_schedulers_user_id" ON "task_schedulers"("user_id")`);
        await q.query(
            `CREATE INDEX "idx_task_schedulers_time_range" ON "task_schedulers"("start_time","end_time")`,
        );

        // --- kolaborasi ---
        await q.query(
            `CREATE INDEX "idx_task_attachments_task_id" ON "task_attachments"("task_id")`,
        );
        await q.query(`CREATE INDEX "idx_task_comments_task_id" ON "task_comments"("task_id")`);
        await q.query(
            `CREATE INDEX "idx_task_comments_parent_id" ON "task_comments"("parent_comment_id")`,
        );
        await q.query(`CREATE INDEX "idx_task_comments_user_id" ON "task_comments"("user_id")`);
        await q.query(`CREATE INDEX "idx_task_likes_task_id" ON "task_likes"("task_id")`);
        await q.query(
            `CREATE INDEX "idx_comment_likes_comment_id" ON "comment_likes"("comment_id")`,
        );

        // --- log & notifikasi ---
        await q.query(
            `CREATE INDEX "idx_activity_logs_workspace_id" ON "activity_logs"("workspace_id")`,
        );
        await q.query(`CREATE INDEX "idx_activity_logs_user_id" ON "activity_logs"("user_id")`);
        await q.query(
            `CREATE INDEX "idx_activity_logs_entity" ON "activity_logs"("entity_type","entity_id")`,
        );
        await q.query(
            `CREATE INDEX "idx_activity_logs_created_at" ON "activity_logs"("created_at")`,
        );
        await q.query(
            `CREATE INDEX "idx_notifications_user_unread" ON "notifications"("user_id") WHERE "is_read" = FALSE`,
        );
        await q.query(
            `CREATE INDEX "idx_notifications_created_at" ON "notifications"("created_at")`,
        );

        // ==========================================
        // 8. TRIGGER: JAGA HIRARKI AKSES
        //    assignee ⊂ project member ⊂ workspace member
        // ==========================================

        // 8a. project member harus member aktif workspace project tersebut
        await q.query(`
      CREATE OR REPLACE FUNCTION "fn_project_member_requires_workspace_member"() RETURNS trigger AS $$
      BEGIN
        IF NEW."deleted_at" IS NULL AND NOT EXISTS (
          SELECT 1
            FROM "projects" p
            JOIN "workspace_members" wm ON wm."workspace_id" = p."workspace_id"
           WHERE p."id" = NEW."project_id"
             AND wm."user_id" = NEW."user_id"
             AND wm."deleted_at" IS NULL
        ) THEN
          RAISE EXCEPTION 'User % bukan member aktif workspace dari project %', NEW."user_id", NEW."project_id"
            USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
        await q.query(`
      CREATE TRIGGER "trg_project_members_require_workspace_member"
        BEFORE INSERT OR UPDATE OF "project_id","user_id","deleted_at" ON "project_members"
        FOR EACH ROW EXECUTE FUNCTION "fn_project_member_requires_workspace_member"()
    `);

        // 8b. assignee harus member aktif project dari task tersebut
        await q.query(`
      CREATE OR REPLACE FUNCTION "fn_task_assignee_requires_project_member"() RETURNS trigger AS $$
      BEGIN
        IF NEW."deleted_at" IS NULL AND NOT EXISTS (
          SELECT 1
            FROM "tasks" t
            JOIN "project_members" pm ON pm."project_id" = t."project_id"
           WHERE t."id" = NEW."task_id"
             AND pm."user_id" = NEW."user_id"
             AND pm."deleted_at" IS NULL
        ) THEN
          RAISE EXCEPTION 'User % bukan member aktif project dari task %', NEW."user_id", NEW."task_id"
            USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
        await q.query(`
      CREATE TRIGGER "trg_task_assignees_require_project_member"
        BEFORE INSERT OR UPDATE OF "task_id","user_id","deleted_at" ON "task_assignees"
        FOR EACH ROW EXECUTE FUNCTION "fn_task_assignee_requires_project_member"()
    `);

        // 8c. cascade soft delete: workspace member -> project member -> assignee
        await q.query(`
      CREATE OR REPLACE FUNCTION "fn_cascade_workspace_member_removal"() RETURNS trigger AS $$
      BEGIN
        UPDATE "project_members" pm
           SET "deleted_at" = NEW."deleted_at",
               "deleted_by" = NEW."deleted_by"
          FROM "projects" p
         WHERE p."id" = pm."project_id"
           AND p."workspace_id" = NEW."workspace_id"
           AND pm."user_id" = NEW."user_id"
           AND pm."deleted_at" IS NULL;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql
    `);
        await q.query(`
      CREATE TRIGGER "trg_workspace_members_cascade_removal"
        AFTER UPDATE OF "deleted_at" ON "workspace_members"
        FOR EACH ROW
        WHEN (OLD."deleted_at" IS NULL AND NEW."deleted_at" IS NOT NULL)
        EXECUTE FUNCTION "fn_cascade_workspace_member_removal"()
    `);

        await q.query(`
      CREATE OR REPLACE FUNCTION "fn_cascade_project_member_removal"() RETURNS trigger AS $$
      BEGIN
        UPDATE "task_assignees" ta
           SET "deleted_at" = NEW."deleted_at",
               "deleted_by" = NEW."deleted_by"
          FROM "tasks" t
         WHERE t."id" = ta."task_id"
           AND t."project_id" = NEW."project_id"
           AND ta."user_id" = NEW."user_id"
           AND ta."deleted_at" IS NULL;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql
    `);
        await q.query(`
      CREATE TRIGGER "trg_project_members_cascade_removal"
        AFTER UPDATE OF "deleted_at" ON "project_members"
        FOR EACH ROW
        WHEN (OLD."deleted_at" IS NULL AND NEW."deleted_at" IS NOT NULL)
        EXECUTE FUNCTION "fn_cascade_project_member_removal"()
    `);
    }

    public async down(q: QueryRunner): Promise<void> {
        // Hapus tabel dari yang paling bergantung ke yang paling dasar (trigger ikut terhapus)
        const tables = [
            'task_status_histories',
            'notifications',
            'activity_logs',
            'comment_likes',
            'task_likes',
            'task_comments',
            'task_attachments',
            'task_schedulers',
            'task_assignees',
            'tasks',
            'milestones',
            'project_attachments',
            'project_members',
            'projects',
            'workspace_members',
            'workspaces',
            'positions',
            'task_status',
            'task_types',
            'project_status',
            'project_types',
            'user_roles',
            'role_permissions',
            'permissions',
            'roles',
            'users',
        ];
        for (const table of tables) {
            await q.query(`DROP TABLE IF EXISTS "${table}"`);
        }

        await q.query(`DROP FUNCTION IF EXISTS "fn_cascade_project_member_removal"()`);
        await q.query(`DROP FUNCTION IF EXISTS "fn_cascade_workspace_member_removal"()`);
        await q.query(`DROP FUNCTION IF EXISTS "fn_task_assignee_requires_project_member"()`);
        await q.query(`DROP FUNCTION IF EXISTS "fn_project_member_requires_workspace_member"()`);
    }
}
