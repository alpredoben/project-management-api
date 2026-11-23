import { HTTP_STATUS } from "../../shared/constants";
import { handle, handleList, pick } from "../../shared/utils/controller.util";
import { createSlug, makeBaseAudit, reqIdParam } from "../../shared/utils/helper";
import { PositionSortField, POSITION_SORT_FIELDS } from "./dto";
import { positionService as service } from "./service";

export class PositionController {
  fetchPagination = handleList<PositionSortField>(
    "position",
    POSITION_SORT_FIELDS,
    "name",
    (query) => service.fetchPagination(query),
    "ASC",
  );

  findById = handle(HTTP_STATUS.OK, "retrieved", "position", (req) =>
    service.findById(reqIdParam(req)),
  );

  create = handle(HTTP_STATUS.CREATED, "created", "position", (req) =>
    service.create({
      name: req.body.name,
      slug: createSlug(req.body.name),
      ...makeBaseAudit(req, "create"),
    }),
  );

  update = handle(HTTP_STATUS.OK, "updated", "position", (req) =>
  {
    return service.update(reqIdParam(req), {
      ...pick(req.body, ["name"]),
      ...makeBaseAudit(req, "update"),
    })
  }
  );

  delete = handle(HTTP_STATUS.OK, "deleted", "position", (req) =>
    service.delete(reqIdParam(req), makeBaseAudit(req, "delete")),
  );
}