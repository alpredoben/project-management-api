import { OpenDataSource } from "../data-source";
import { exampleSeeder } from "./example.seeder";
import { positionSeeder } from "./position.seeder";
import { projectStatusSeeder } from "./projectStatus.seeder";
import { projectTypeSeeder } from "./projectTypes.seeder";
import { rolesSeeder } from "./roles.seeder";
import { taskStatusSeeder } from "./taskStatus.seeder";
import { taskTypeSeeder } from "./taskType.seeder";
import { userSeeder } from "./user.seeder";

const runSeeders = async (): Promise<void> => {
   await OpenDataSource.initialize();
  try {
    await OpenDataSource.transaction(async (manager) => {
      await positionSeeder.seed(manager);
      await rolesSeeder.seed(manager);
      await userSeeder.seed(manager);
      await projectStatusSeeder.seed(manager);
      await projectTypeSeeder.seed(manager);
      await taskStatusSeeder.seed(manager);
      await taskTypeSeeder.seed(manager);
      await exampleSeeder.seed(manager)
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
