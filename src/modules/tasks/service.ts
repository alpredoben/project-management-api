import i18next from "i18next";
import { Task } from "../../database/entities/task.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { HTTP_STATUS } from "../../shared/constants";
import { AppError, notFoundError } from "../../shared/utils/error.util";
import { milestoneService } from "../milestones/service";
import { projectService } from "../projects/service";
import { taskStatusService } from "../task-status/service";
import { taskTypeService } from "../task-types/service";
import { userService } from "../user/service";
import { TaskListQuery, TaskTrackingQuery } from "./dto";
import { TaskRepository } from "./repository";

export class TaskService {
  private readonly repository: TaskRepository;

  constructor() {
    this.repository = new TaskRepository();
  }

  fetchPagination(
    query: TaskListQuery,
  ): Promise<{ data: Task[]; meta: In_API_AttributMeta }> {
    return this.repository.fetchPagination(query);
  }

  async findById(id: string, complex: boolean = true): Promise<Task> {
    const task = await this.repository.findById(id, complex);
    if (!task) throw notFoundError("tugas");
    return task;
  }

  async fetchTracking(
    query: TaskTrackingQuery,
  ): Promise<{ total_tasks: number; tasks: Task[] }> {
    await projectService.findById(query.project_id, false);
    if (query.task_status_id) {
      await taskStatusService.findById(query.task_status_id);
    }

    const { data, total } = await this.repository.fetchTracking(query);
    return { total_tasks: total, tasks: data };
  }

  async create(
    input: Partial<Task> & Pick<Task, "project_id" | "title" | "task_key">,
  ): Promise<Task> {
    await this.validateReferences(input);
    await this.validateUniqueTitle(input.title, input.project_id);
    this.validateDateRange(input.start_date, input.end_date);

    const task = this.repository.create({
      ...input,
      title: input.title.trim(),
    });
    const saved = await this.repository.save(task);
    return this.findById(saved.id, false);
  }

  async update(id: string, input: Partial<Task>): Promise<Task> {
    // 1. Muat entity penuh (tanpa relasi) agar kolom FK tidak tertimpa objek relasi
    const task = await this.repository.findEntityById(id);
    if (!task) throw notFoundError("tugas");

    // 2. Validasi referensi (project, milestone, type, status, user)
    await this.validateReferences(input);

    // 3. Validasi title unik terhadap task lain (ID berbeda) pada proyek akhir
    if (input.title !== undefined || input.project_id !== undefined) {
      await this.validateUniqueTitle(
        input.title ?? task.title,
        input.project_id ?? task.project_id,
        id,
      );
    }

    // 4. Terapkan perubahan hanya untuk field yang dikirim
    if (input.project_id !== undefined) task.project_id = input.project_id;
    if (input.milestone_id !== undefined)
      task.milestone_id = input.milestone_id;
    if (input.task_type_id !== undefined)
      task.task_type_id = input.task_type_id;
    if (input.task_status_id !== undefined)
      task.task_status_id = input.task_status_id;
    if (input.user_requested_id !== undefined)
      task.user_requested_id = input.user_requested_id;
    if (input.title !== undefined) task.title = input.title.trim();
    if (input.description !== undefined) task.description = input.description;
    if (input.priority !== undefined) task.priority = input.priority;
    if (input.estimated_hours !== undefined)
      task.estimated_hours = input.estimated_hours;
    if (input.start_date !== undefined) task.start_date = input.start_date;
    if (input.end_date !== undefined) task.end_date = input.end_date;
    if (input.mom_number !== undefined) task.mom_number = input.mom_number;
    if (input.mom_date !== undefined) task.mom_date = input.mom_date;
    if (input.updated_by !== undefined) task.updated_by = input.updated_by;
    if (input.updated_at !== undefined) task.updated_at = input.updated_at;

    // 5. Validasi rentang tanggal memakai nilai akhir
    this.validateDateRange(task.start_date, task.end_date);

    // 6. Simpan entity utuh
    await this.repository.save(task);

    // 7. Ambil ulang agar response berisi data terbaru
    return this.findById(id);
  }

  async delete(
    id: string,
    audit: Partial<Task>,
  ): Promise<{ id: string; title: string }> {
    const task = await this.repository.findEntityById(id);
    if (!task) throw notFoundError("tugas");

    await this.repository.softDelete({ ...task, ...audit });
    return { id: task.id, title: task.title };
  }

  private async validateReferences(input: Partial<Task>): Promise<void> {
    if (input.project_id !== undefined) {
      await projectService.findById(input.project_id, false);
    }
    if (input.milestone_id) {
      await milestoneService.findById(input.milestone_id, false);
    }
    if (input.task_type_id) {
      await taskTypeService.findById(input.task_type_id);
    }
    if (input.task_status_id) {
      await taskStatusService.findById(input.task_status_id);
    }
    if (input.user_requested_id) {
      await userService.findById(input.user_requested_id);
    }
  }

  private async validateUniqueTitle(
    title: string,
    projectId: string,
    excludeId?: string,
  ): Promise<void> {
    const duplicate = await this.repository.findByTitle(
      title,
      projectId,
      excludeId,
    );
    if (duplicate) {
      throw new AppError(
        i18next.t("error.default.alreadyExists", {
          m: "title",
          defaultValue: "Judul tugas sudah digunakan pada proyek ini",
        }),
        HTTP_STATUS.BAD_REQUEST,
      );
    }
  }

  private validateDateRange(
    startDate: Date | string | null | undefined,
    endDate: Date | string | null | undefined,
  ): void {
    if (
      startDate &&
      endDate &&
      new Date(endDate).getTime() < new Date(startDate).getTime()
    ) {
      throw new AppError(
        i18next.t("error.default.afterOrEqual", {
          m: "end_date",
          target: "start_date",
        }),
        HTTP_STATUS.BAD_REQUEST,
      );
    }
  }
}

export const taskService = new TaskService();
