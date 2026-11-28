import { MigrationInterface, QueryRunner } from "typeorm";

export class AlignUserAccountColumns1770000000000
  implements MigrationInterface
{
  name = "AlignUserAccountColumns1770000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasPassword = await queryRunner.hasColumn("users", "password");
    const hasPasswordHash = await queryRunner.hasColumn("users", "password_hash");

    if (!hasPassword && hasPasswordHash) {
      await queryRunner.renameColumn("users", "password_hash", "password");
    }

    const tokenColumns = [
      ["email_verification_token_hash", "email_verification_token"],
      ["password_reset_token_hash", "password_reset_token"],
      ["refresh_token_hash", "refresh_token"],
    ] as const;
    for (const [legacyName, modelName] of tokenColumns) {
      if (
        (await queryRunner.hasColumn("users", legacyName)) &&
        !(await queryRunner.hasColumn("users", modelName))
      ) {
        await queryRunner.renameColumn("users", legacyName, modelName);
      }
    }

    if (!(await queryRunner.hasColumn("users", "phone_number"))) {
      await queryRunner.query(`
        ALTER TABLE "users"
        ADD COLUMN "phone_number" VARCHAR(150)
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn("users", "phone_number")) {
      await queryRunner.query(
        `ALTER TABLE "users" DROP COLUMN "phone_number"`,
      );
    }
    if (
      (await queryRunner.hasColumn("users", "password")) &&
      !(await queryRunner.hasColumn("users", "password_hash"))
    ) {
      await queryRunner.renameColumn("users", "password", "password_hash");
    }

    const tokenColumns = [
      ["email_verification_token", "email_verification_token_hash"],
      ["password_reset_token", "password_reset_token_hash"],
      ["refresh_token", "refresh_token_hash"],
    ] as const;
    for (const [modelName, legacyName] of tokenColumns) {
      if (
        (await queryRunner.hasColumn("users", modelName)) &&
        !(await queryRunner.hasColumn("users", legacyName))
      ) {
        await queryRunner.renameColumn("users", modelName, legacyName);
      }
    }
  }
}
