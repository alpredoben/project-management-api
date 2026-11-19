import { HTTP_STATUS } from "../../shared/constants";
import {
  handle,
  handleList,
  pick,
} from "../../shared/utils/controller.util";
import { makeBaseAudit, reqIdParam } from "../../shared/utils/helper";
import { USER_SORT_FIELDS, UserSortField } from "./dto";
import { userService as service } from "./service";

export class UserController {
  fetchPagination = handleList<UserSortField>(
    "user",
    USER_SORT_FIELDS,
    "created_at",
    (query) => service.fetchPagination(query),
  );

  findById = handle(HTTP_STATUS.OK, "retrieved", "user", (req) =>
    service.findById(reqIdParam(req)),
  );

  create = handle(HTTP_STATUS.CREATED, "created", "user", (req) =>
    service.create({
      name: req.body.name,
      nip: req.body.nip,
      email: req.body.email,
      password: req.body.password,
      phone_number: req.body.phone_number ?? null,
      ...makeBaseAudit(req, "create"),
    }),
  );

  update = handle(HTTP_STATUS.OK, "updated", "user", (req) =>
    service.update(reqIdParam(req), {
      ...pick(req.body, [
        "name",
        "nip",
        "email",
        "password",
        "phone_number",
      ]),
      ...makeBaseAudit(req, "update"),
    }),
  );

  delete = handle(HTTP_STATUS.OK, "deleted", "user", (req) =>
    service.delete(reqIdParam(req), makeBaseAudit(req, "delete")),
  );

  setRoles = handle(HTTP_STATUS.OK, "updated", "user roles", (req) =>
    service.setRoles(
      reqIdParam(req),
      req.body.role_ids,
      makeBaseAudit(req, "update"),
    ),
  );

}
