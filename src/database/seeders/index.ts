import { OpenDataSource } from "../data-source";
import { positionSeeder } from "./position.seeder";
import { projectSeeder } from "./projectStatus.seeder";
import { projectType } from "./projectTypes.seeder";
import { rolesSeeder } from "./roles.seeder";
import { userSeeder } from "./user.seeder";

const runSeeders = async (): Promise<void> => {
   await OpenDataSource.initialize();
  try {
    await OpenDataSource.transaction(async (manager) => {
      await positionSeeder.seed(manager);
      await rolesSeeder.seed(manager);
      await userSeeder.seed(manager);
      await projectSeeder.seed(manager);
      await projectType.seed(manager)
    });
    console.info("Database seeders completed successfully.");
  } finally {
    await OpenDataSource.destroy();
  }
};

runSeeders().catch((error: unknown) => {
  console.error("Database seeding failed.", error);
  process.exitCode = 1;
});
