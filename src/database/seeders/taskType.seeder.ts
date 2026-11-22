
import { randomUUID } from "crypto";
import { EntityManager, ILike } from "typeorm";
import { TaskType } from "../entities/task_type.entity";

const rowsData = [
  {
    name: 'Feature',
    description: 'Development of new features according to product or client needs',
  },
  {
    name: 'Bug',
    description: 'Fixes for malfunctions, errors, or unexpected behavior',
  },
  {
    name: 'Enhancement',
    description: 'Performance improvements, UX enhancements, or refinements to existing features',
  },
  {
    name: 'Chore',
    description: 'Operational tasks, configuration, refactoring, or technical administration',
  },
  {
    name: 'Research / Spike',
    description: 'Technical investigation, proof of concept, or requirements analysis',
  },
];

export class TaskTypeSeeder {
  public async seed(manager: EntityManager): Promise<void> {
    const repository = manager.getRepository(TaskType);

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

export const taskTypeSeeder = new TaskTypeSeeder();