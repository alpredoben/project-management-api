import { HTTP_STATUS } from "../../shared/constants";
import { handle, handleList, pick } from "../../shared/utils/controller.util";
import {
  convertToString,
  generateKeyCode,
  makeBaseAudit,
  reqIdParam,
} from "../../shared/utils/helper";
import {
  TASK_FILTER_FIELDS,
  TASK_SORT_FIELDS,
  TaskFilterField,
  TaskSortField,
} from "./dto";
import { taskService as service } from "./service";

export class TaskController {
  fetchPagination = handleList<TaskSortField, TaskFilterField>(
    "task",
    TASK_SORT_FIELDS,
    "created_at",
    (query) => service.fetchPagination(query),
    "DESC",
    TASK_FILTER_FIELDS,
  );

  findById = handle(HTTP_STATUS.OK, "retrieved", "task", (req) =>
    service.findById(reqIdParam(req)),
  );

  create = handle(HTTP_STATUS.CREATED, "created", "task", (req) =>
    service.create({
      project_id: req.body.project_id,
      milestone_id: req.body.milestone_id ?? null,
      task_type_id: req.body.task_type_id ?? null,
      task_status_id: req.body.task_status_id ?? null,
      user_requested_id: req.body.user_requested_id ?? null,
      task_key: generateKeyCode(),
      title: req.body.title,
      description: req.body.description ?? null,
      priority: req.body.priority,
      estimated_hours: req.body.estimated_hours,
      start_date: req.body.start_date ?? null,
      end_date: req.body.end_date ?? null,
      mom_number: req.body.mom_number ?? null,
      mom_date: req.body.mom_date ?? null,
      ...makeBaseAudit(req, "create"),
    }),
  );

  update = handle(HTTP_STATUS.OK, "updated", "task", (req) =>
    service.update(reqIdParam(req), {
      ...pick(req.body, [
        "project_id",
        "milestone_id",
        "task_type_id",
        "task_status_id",
        "user_requested_id",
        "title",
        "description",
        "priority",
        "estimated_hours",
        "start_date",
        "end_date",
        "mom_number",
        "mom_date",
      ]),
      ...makeBaseAudit(req, "update"),
    }),
  );

  delete = handle(HTTP_STATUS.OK, "deleted", "task", (req) =>
    service.delete(reqIdParam(req), makeBaseAudit(req, "delete")),
  );

  tracking = handle(HTTP_STATUS.OK, "retrieved", "task tracking", (req) =>
    service.fetchTracking({
      project_id: convertToString(req.query["project_id"]) as string,
      task_status_id: convertToString(req.query["task_status_id"]),
    }),
  );
}
