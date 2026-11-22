
import { randomUUID } from "crypto";
import { EntityManager, ILike } from "typeorm";
import { ProjectType } from "../entities/project_type.entity";

const rowsData = [
  {
    name: 'INTERNAL',
    description: 'Internal projects for operational needs or company development',
    
  },
  {
    name: 'CLIENT',
    description: 'External projects carried out for clients or customers.',
  },
  {
    name: 'RESEARCH',
    description: 'Research projects, technology exploration, or new product development',
  },
  {
    name: 'MAINTENANCE',
    description: 'Routine maintenance, bug fixing, or technical support projects',
  },
  {
    name: 'INFRASTRUCTURE',
    description: 'Projects related to networks, servers, the cloud, or IT infrastructure',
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

      if(!existing) {
        const result = repository.create({
          id: randomUUID(),
          name: r.name,
          description: r.description,
        })

        await repository.save(result);
      }
      else {
        await repository.update({id: existing.id}, {
          ...existing,
          name: r.name,
          description: r.description,
        });
      }
    }

  }
}

export const projectTypeSeeder = new ProjectTypeSeeder();