import { param, query } from "express-validator";
import {
  mustUUID,
  t,
} from "../../shared/utils/validation.util";

export const maxLength = (label: string, max: number) =>
  t("error.default.maxLength", { m: label, max: String(max) });

export const attachmentValidation = [
  param("projectId").isUUID().withMessage(mustUUID("projectId")),
  param("attachmentId").isUUID().withMessage(mustUUID("attachmentId"))
];

export const attachmentUploadValidation = [
  param("id").isUUID().withMessage(mustUUID("id")),
];

export const attachmentListValidation = [
  query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  query("project_id").optional().isUUID().withMessage(mustUUID("project_id")),
    query("sort_by")
      .optional()
      .isIn([
        "created_at",
        "updated_at",
        "file_name",
        "file_size",
        "description",
      ])
      .withMessage(t("error.default.not_supported", { m: "sort_by" })),
    query("order_by")
      .optional()
      .isIn(["ASC", "DESC", "asc", "desc"])
      .withMessage("order_by harus ASC atau DESC."),
    query("search")
      .optional()
      .isString()
      .isLength({ max: 100 })
      .withMessage(maxLength("pencarian", 100)),

      
];