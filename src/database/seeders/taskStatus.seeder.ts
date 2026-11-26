import { randomUUID } from "crypto";
import { EntityManager, ILike } from "typeorm";
import { TaskStatus } from "../entities/task_status.entity";

const rowsData = [
  {
    name: "Backlog",
    color_code: "#94A3B8",
    description:
      "The task has been captured and prioritized, awaiting scheduling into an active sprint.",
    sequence_order: 1,
  },
  {
    name: "To Do",
    color_code: "#323c4b",
    description:
      "The task has not yet been started and is in the backlog/sprint queue.",
    sequence_order: 2,
  },
  {
    name: "In Progress",
    color_code: "#0EA5E9",
    description:
      "The task is currently being actively worked on by the assignee.",
    sequence_order: 3,
  },
  {
    name: "Review",
    color_code: "#8B5CF6",
    description: "The task has been completed and is awaiting review or QA.",
    sequence_order: 4,
  },
  {
    name: "Done",
    color_code: "#10B981",
    description: "The task has been completed and approved.",
    sequence_order: 5,
  },
  {
    name: "Blocked",
    color_code: "#F59E0B",
    description:
      "Tasks hindered by dependencies, issues, or external constraints",
    sequence_order: 6,
  },
  {
    name: "Cancelled",
    color_code: "#EF4444",
    sequence_order: 7,
    description: "The task was canceled and is no longer needed",
  },
];

export class TaskStatusSeeder {
  public async seed(manager: EntityManager): Promise<void> {
    const repository = manager.getRepository(TaskStatus);

    for (const r of rowsData) {
      const existing = await repository.findOne({
        where: { name: ILike(`%${r.name}%`) },
        withDeleted: true,
      });

      if (!existing) {
        const result = repository.create({
          id: randomUUID(),
          name: r.name,
          color_code: r.color_code,
          description: r.description,
          sequence_order: r.sequence_order,
        });

        await repository.save(result);
      } else {
        await repository.update(
          { id: existing.id },
          {
            ...existing,
            name: r.name,
            color_code: r.color_code,
            description: r.description,
            sequence_order: r.sequence_order,
          },
        );
      }
    }
  }
}

export const taskStatusSeeder = new TaskStatusSeeder();
