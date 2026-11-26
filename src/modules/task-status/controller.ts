import { HTTP_STATUS } from "../../shared/constants";
import { handle, handleList, pick } from "../../shared/utils/controller.util";
import { makeBaseAudit, reqIdParam } from "../../shared/utils/helper";
import { TASK_STATUS_SORT_FIELDS, TaskStatusSortField } from "./dto";
import { taskStatusService as service } from "./service";

export class TaskStatusController {
  fethAll = handle(HTTP_STATUS.OK, "retrieved", "task status", (req) => {
    return service.fetchAll();
  });

  fetchPagination = handleList<TaskStatusSortField>(
    "status tugas",
    TASK_STATUS_SORT_FIELDS,
    "sequence_order",
    (query) => service.fetchPagination(query),
    "ASC",
  );

  findById = handle(HTTP_STATUS.OK, "retrieved", "task status", (req) =>
    service.findById(reqIdParam(req)),
  );

  create = handle(HTTP_STATUS.CREATED, "created", "task status", (req) =>
    service.create({
      name: req.body.name,
      color_code: req.body.color_code ?? "#FFFFFF",
      sequence_order: req.body.sequence_order ?? 0,
      description:
        req.body.description && req.body.description != ""
          ? req.body.description
          : null,
      ...makeBaseAudit(req, "create"),
    }),
  );

  update = handle(HTTP_STATUS.OK, "updated", "task status", (req) =>
    service.update(reqIdParam(req), {
      ...pick(req.body, [
        "name",
        "color_code",
        "sequence_order",
        "description",
      ]),
      ...makeBaseAudit(req, "update"),
    }),
  );

  delete = handle(HTTP_STATUS.OK, "deleted", "task status", (req) =>
    service.delete(reqIdParam(req), makeBaseAudit(req, "delete")),
  );
}
