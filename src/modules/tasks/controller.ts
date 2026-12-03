import { RequestHandler } from "express";
import { HTTP_STATUS } from "../../shared/constants";
import { handle, handleList, pick } from "../../shared/utils/controller.util";
import {
  generateKeyCode,
  getStringMessage,
  makeBaseAudit,
  makeSuccessMessage,
  reqIdParam,
} from "../../shared/utils/helper";
import { ResponseAPI } from "../../shared/utils/response-api.util";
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
      task_status_id: req.body.task_status_id,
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


  changeStatus: RequestHandler = async (req, res, next) => {
    try {
      const { outcome, task } = await service.changeStatus(reqIdParam(req), {
        task_status_id: req.body.task_status_id,
        expected_version: Number(req.body.expected_version),
        idempotency_key: req.header("Idempotency-Key") ?? null,
        audit: makeBaseAudit(req, "update"),
      });

      if (outcome === "conflict") {
        ResponseAPI.error(
          res,
          HTTP_STATUS.CONFLICT,
          getStringMessage(
            req,
            "error.default.conflict",
            "Data tugas sudah berubah, silakan sinkronkan ulang.",
          ),
          undefined,
          task,
        );
        return;
      }

      ResponseAPI.success(
        res,
        HTTP_STATUS.OK,
        makeSuccessMessage(req, "updated", "task"),
        task,
      );
    } catch (error) {
      next(error);
    }
  };
}