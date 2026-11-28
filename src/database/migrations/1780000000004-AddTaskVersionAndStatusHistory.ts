import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTaskVersionAndStatusHistory1780000000000
  implements MigrationInterface
{
  name = "AddTaskVersionAndStatusHistory1780000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tasks" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_tasks_project_status" ON "tasks" ("project_id", "task_status_id")`,
    );
    await queryRunner.query(`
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
    await queryRunner.query(
      `CREATE INDEX "idx_task_status_histories_task" ON "task_status_histories" ("task_id", "changed_at")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "idx_task_status_histories_idem" ON "task_status_histories" ("task_id", "idempotency_key") WHERE "idempotency_key" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "task_status_histories"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_tasks_project_status"`);
    await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "version"`);
  }
}