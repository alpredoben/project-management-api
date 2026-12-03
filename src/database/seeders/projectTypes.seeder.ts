import { randomUUID } from "crypto";
import { EntityManager, ILike } from "typeorm";
import { ProjectType } from "../entities/project_type.entity";

const rowsData = [
   {
    name: "Company",
    description:
      "Company projects for operational needs or company development",
  },
  {
    name: "Internal",
    description:
      "Internal projects for operational needs or company development",
  },
  {
    name: "Client",
    description: "External projects carried out for clients or customers.",
  },
  {
    name: "Research",
    description:
      "Research projects, technology exploration, or new product development",
  },
  {
    name: "Maintenance",
    description:
      "Routine maintenance, bug fixing, or technical support projects",
  },
  {
    name: "Infrastructure",
    description:
      "Projects related to networks, servers, the cloud, or IT infrastructure",
  },
  {
    name: "Personal",
    description: "This is personal project",
  },
  {
    name: "Official & Administration",
    description: "The official and administration type of project",
  },
];

export class ProjectTypeSeeder {
  public async seed(manager: EntityManager): Promise<void> {
    const repository = manager.getRepository(ProjectType);

    for (const r of rowsData) {
      const existing = await repository.findOne({
        where: { name: ILike(`%${r.name}%`) },
        withDeleted: true,
      });

      if (!existing) {
        const result = repository.create({
          id: randomUUID(),
          name: r.name,
          description: r.description,
        });

        await repository.save(result);
      } else {
        await repository.update(
          { id: existing.id },
          {
            ...existing,
            name: r.name,
            description: r.description,
          },
        );
      }
    }
  }
}

export const projectTypeSeeder = new ProjectTypeSeeder();
