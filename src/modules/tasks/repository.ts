import { IsNull, Repository } from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { Task } from "../../database/entities/task.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import {
  TASK_FILTER_FIELDS,
  TaskFilterField,
  TaskListQuery,
  TaskTrackingQuery,
} from "./dto";

const FILTER_COLUMNS: Record<TaskFilterField, string> = {
  project_id: "task.project_id",
  milestone_id: "task.milestone_id",
  task_type_id: "task.task_type_id",
  task_status_id: "task.task_status_id",
  user_requested_id: "task.user_requested_id",
  priority: "task.priority",
};

const TASK_COLUMNS = [
  "task.id",
  "task.project_id",
  "task.milestone_id",
  "task.task_type_id",
  "task.task_status_id",
  "task.user_requested_id",
  "task.task_key",
  "task.title",
  "task.description",
  "task.priority",
  "task.estimated_hours",
  "task.start_date",
  "task.end_date",
  "task.mom_number",
  "task.mom_date",
  "task.created_at",
  "task.updated_at",
];

const RELATION_COLUMNS = [
  "project.id",
  "project.name",
  "project.key",
  "milestone.id",
  "milestone.title",
  "taskType.id",
  "taskType.name",
  "taskStatus.id",
  "taskStatus.name",
  "taskStatus.color_code",
  "taskStatus.sequence_order",
];

export class TaskRepository {
  private readonly tasks: Repository<Task>;

  constructor() {
    this.tasks = OpenDataSource.getRepository(Task);
  }

  private baseQuery() {
    return this.tasks
      .createQueryBuilder("task")
      .select(TASK_COLUMNS)
      .leftJoin("task.project", "project")
      .leftJoin("task.milestone", "milestone")
      .leftJoin("task.task_type", "taskType")
      .leftJoin("task.task_status", "taskStatus")
      .addSelect(RELATION_COLUMNS)
      .where("task.deleted_at IS NULL");
  }

  async fetchPagination(
    query: TaskListQuery,
  ): Promise<{ data: Task[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.baseQuery();

    if (query.search && query.search != "") {
      queryBuilder.andWhere(
        "(LOWER(task.title) LIKE LOWER(:search) OR LOWER(task.task_key) LIKE LOWER(:search))",
        { search: `%${query.search}%` },
      );
    }

    for (const field of TASK_FILTER_FIELDS) {
      const value = query[field];
      if (value && value != "") {
        queryBuilder.andWhere(`${FILTER_COLUMNS[field]} = :${field}`, {
          [field]: value,
        });
      }
    }

    const [data, totalItems] = await queryBuilder
      .orderBy(`task.${query.sortBy}`, query.orderBy)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  /**
   * Daftar task milik satu proyek (opsional: satu status) beserta jumlahnya.
   * Tanpa paginasi, diurutkan berdasarkan urutan status lalu terbaru.
   */
  async fetchTracking(
    query: TaskTrackingQuery,
  ): Promise<{ data: Task[]; total: number }> {
    const queryBuilder = this.baseQuery().andWhere(
      "task.project_id = :projectId",
      { projectId: query.project_id },
    );

    if (query.task_status_id) {
      queryBuilder.andWhere("task.task_status_id = :taskStatusId", {
        taskStatusId: query.task_status_id,
      });
    }

    const [data, total] = await queryBuilder
      .orderBy("taskStatus.sequence_order", "ASC")
      .addOrderBy("task.created_at", "DESC")
      .getManyAndCount();

    return { data, total };
  }

  findById(id: string, complex: boolean = true): Promise<Task | null> {
    if (!complex) {
      return this.tasks.findOne({ 
        where: { id, deleted_at: IsNull() } ,
        select: {
          id: true,
          project_id: true,
          milestone_id: true,
          task_type_id: true,
          task_status_id: true,
          user_requested_id: true,
          task_key: true,
          title: true,
          description: true,
          priority: true,
          estimated_hours: true,
          start_date: true,
          end_date: true,
          mom_number: true,
          mom_date: true,
          created_at: true,
          updated_at: true,
        }
      });
    }

    return this.tasks.findOne({
      where: { id, deleted_at: IsNull() },
      relations: ["project", "milestone", "task_type", "task_status"],
      select: {
        id: true,
        project_id: true,
        milestone_id: true,
        task_type_id: true,
        task_status_id: true,
        user_requested_id: true,
        task_key: true,
        title: true,
        description: true,
        priority: true,
        estimated_hours: true,
        start_date: true,
        end_date: true,
        mom_number: true,
        mom_date: true,
        created_at: true,
        updated_at: true,
        project: { id: true, name: true, key: true },
        milestone: { id: true, title: true },
        task_type: { id: true, name: true, description: true },
        task_status: {
          id: true,
          name: true,
          color_code: true,
          sequence_order: true,
        },
      },
    });
  }

  /**
   * Entity penuh tanpa relasi, khusus untuk proses update/delete.
   * Kolom FK ikut terambil dan tidak ditimpa objek relasi saat save().
   */
  findEntityById(id: string): Promise<Task | null> {
    return this.tasks.findOne({ where: { id, deleted_at: IsNull() } });
  }

  /**
   * Cari task aktif dengan title sama (case-insensitive) pada proyek yang sama.
   * Jika excludeId diisi, task dengan ID tersebut diabaikan (untuk update).
   */
  findByTitle(
    title: string,
    projectId: string,
    excludeId?: string,
  ): Promise<Task | null> {
    const queryBuilder = this.tasks
      .createQueryBuilder("task")
      .select(["task.id"])
      .where("task.deleted_at IS NULL")
      .andWhere("task.project_id = :projectId", { projectId })
      .andWhere("LOWER(task.title) = LOWER(:title)", { title: title.trim() });

    if (excludeId) {
      queryBuilder.andWhere("task.id != :excludeId", { excludeId });
    }

    return queryBuilder.getOne();
  }

  create(data: Partial<Task>): Task {
    return this.tasks.create(data);
  }

  save(task: Task): Promise<Task> {
    return this.tasks.save(task);
  }

  softDelete(task: Task): Promise<Task> {
    return this.tasks.save(task);
  }
}
