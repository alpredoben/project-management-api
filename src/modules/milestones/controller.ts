import { HTTP_STATUS } from "../../shared/constants";
import { handle, handleList, pick } from "../../shared/utils/controller.util";
import { makeBaseAudit, reqIdParam } from "../../shared/utils/helper";
import {
  MILESTONE_FILTER_FIELDS,
  MILESTONE_SORT_FIELDS,
  MilestoneFilterField,
  MilestoneSortField,
} from "./dto";
import { milestoneService as service } from "./service";

export class MilestoneController {
  fetchPagination = handleList<MilestoneSortField, MilestoneFilterField>(
    "milestone",
    MILESTONE_SORT_FIELDS,
    "created_at",
    (query) => service.fetchPagination(query),
    "ASC",
    MILESTONE_FILTER_FIELDS,
  );

  findById = handle(HTTP_STATUS.OK, "retrieved", "milestone", (req) =>
    service.findById(reqIdParam(req)),
  );

  create = handle(HTTP_STATUS.CREATED, "created", "milestone", (req) =>
    service.create({
      project_id: req.body.project_id,
      title: req.body.title,
      description: req.body.description ?? null,
      ...(req.body.status !== undefined ? { status: req.body.status } : {}),
      ...makeBaseAudit(req, "create"),
    }),
  );

  update = handle(HTTP_STATUS.OK, "updated", "milestone", (req) => {
    const payload = pick(req.body, [
      "project_id",
      "title",
      "description",
      "status",
    ]);

    return service.update(reqIdParam(req), {
      ...payload,
      ...makeBaseAudit(req, "update"),
    });
  });

  delete = handle(HTTP_STATUS.OK, "deleted", "milestone", (req) =>
    service.delete(reqIdParam(req), makeBaseAudit(req, "delete")),
  );
}
