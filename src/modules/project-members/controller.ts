import { HTTP_STATUS } from "../../shared/constants";
import {
  handle,
  handleList,
  pick,
} from "../../shared/utils/controller.util";
import { makeBaseAudit, reqIdParam } from "../../shared/utils/helper";
import {
  PROJECT_MEMBER_SORT_FIELDS,
  ProjectMemberSortField,
} from "./dto";
import { projectMemberService as service } from "./service";

export class ProjectMemberController {
  fetchPagination = handleList<ProjectMemberSortField>(
    "project members",
    PROJECT_MEMBER_SORT_FIELDS,
    "updated_at",
    (query) => service.fetchPagination(query),
  );

  findById = handle(
    HTTP_STATUS.OK,
    "retrieved",
    "project members",
    (req) => service.findById(reqIdParam(req)),
  );

  create = handle(
    HTTP_STATUS.CREATED,
    "created",
    "project members",
    (req) =>
      service.create({
        project_id: req.body.project_id,
        user_id: req.body.user_id,
        person_in_charge: req.body.person_in_charge ?? false,
        ...makeBaseAudit(req, "create"),
      }),
  );

  update = handle(
    HTTP_STATUS.OK,
    "updated",
    "project members",
    (req) =>
      service.update(reqIdParam(req), {
        ...pick(req.body, ["project_id", "user_id"]),
        ...makeBaseAudit(req, "update"),
      }),
  );

  delete = handle(
    HTTP_STATUS.OK,
    "deleted",
    "project members",
    (req) =>
      service.delete(reqIdParam(req), makeBaseAudit(req, "delete")),
  );
}