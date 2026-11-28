import { body, header, param, query } from "express-validator";
import {
  atLeastOneOf,
  listQueryValidation,
  maxLength,
  mustText,
  mustUUID,
  required,
  t,
} from "../../shared/utils/validation.util";
import {
  TASK_FILTER_FIELDS,
  TASK_PRIORITIES,
  TASK_SORT_FIELDS,
  TASK_UUID_FILTER_FIELDS,
} from "./dto";

const titleValidation = (optional = false) => {
  const validation = body("title");
  if (optional) validation.optional();
  else validation.exists().withMessage(required("title")).bail();
  return validation
    .isString()
    .withMessage(mustText("title"))
    .bail()
    .trim()
    .notEmpty()
    .withMessage(required("title"))
    .bail()
    .isLength({ max: 255 })
    .withMessage(maxLength("title", 255));
};

const projectIdBodyValidation = (optional = false) => {
  const validation = body("project_id");
  if (optional) validation.optional();
  else validation.exists().withMessage(required("project_id")).bail();
  return validation.isUUID().withMessage(mustUUID("project_id"));
};

const nullableUuidBodyValidation = (field: "milestone_id" | "task_type_id") =>
  body(field)
    .optional({ nullable: true })
    .isUUID()
    .withMessage(mustUUID(field));

/** Khusus create: wajib diisi, tidak boleh kosong/null. */
const taskStatusIdBodyValidation = () =>
  body("task_status_id")
    .exists()
    .withMessage(required("task_status_id"))
    .bail()
    .notEmpty()
    .withMessage(required("task_status_id"))
    .bail()
    .isUUID()
    .withMessage(mustUUID("task_status_id"));

const descriptionValidation = () =>
  body("description")
    .optional({ nullable: true })
    .isString()
    .withMessage(mustText("description"));

const priorityValidation = () =>
  body("priority")
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage(t("error.default.invalidFormat", { m: "priority" }));

const estimatedHoursValidation = () =>
  body("estimated_hours")
    .optional()
    .isFloat({ min: 0, max: 999.99 })
    .withMessage(t("error.default.invalidFormat", { m: "estimated_hours" }));

const dateTimeValidation = (field: "start_date" | "end_date") =>
  body(field)
    .optional({ nullable: true })
    .isISO8601({ strict: true })
    .withMessage(t("error.default.invalidFormat", { m: field }));

const dateRangeValidation = body()
  .custom((_value, { req }) => {
    const { start_date, end_date } = req.body ?? {};
    if (!start_date || !end_date) return true;
    return new Date(end_date).getTime() >= new Date(start_date).getTime();
  })
  .withMessage(
    t("error.default.afterOrEqual", {
      m: "end_date",
      target: "start_date",
    }),
  );

const momNumberValidation = () =>
  body("mom_number")
    .optional({ nullable: true })
    .isString()
    .withMessage(mustText("mom_number"))
    .bail()
    .isLength({ max: 100 })
    .withMessage(maxLength("mom_number", 100));

const momDateValidation = () =>
  body("mom_date")
    .optional({ nullable: true })
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage(t("error.default.invalidFormat", { m: "mom_date" }))
    .bail()
    .isISO8601({ strict: true })
    .withMessage(t("error.default.invalidFormat", { m: "mom_date" }));

export const taskListValidation = [
  ...listQueryValidation(TASK_SORT_FIELDS),
  ...TASK_FILTER_FIELDS.map((field) =>
    field === "priority"
      ? query(field)
          .optional()
          .isIn(TASK_PRIORITIES)
          .withMessage(t("error.default.invalidFormat", { m: field }))
      : query(field).optional().isUUID().withMessage(mustUUID(field)),
  ),
];

export const taskIdValidation = [
  param("id").isUUID().withMessage(mustUUID("id")),
];

export const taskTrackingValidation = [
  query("project_id")
    .exists()
    .withMessage(required("project_id"))
    .bail()
    .isUUID()
    .withMessage(mustUUID("project_id")),
  query("task_status_id")
    .optional()
    .isUUID()
    .withMessage(mustUUID("task_status_id")),
];

export const taskCreateValidation = [
  projectIdBodyValidation(),
  nullableUuidBodyValidation("milestone_id"),
  nullableUuidBodyValidation("task_type_id"),
  taskStatusIdBodyValidation(),
  titleValidation(),
  descriptionValidation(),
  priorityValidation(),
  estimatedHoursValidation(),
  dateTimeValidation("start_date"),
  dateTimeValidation("end_date"),
  dateRangeValidation,
  momNumberValidation(),
  momDateValidation(),
];

const UPDATABLE_FIELDS = [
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
];

export const taskUpdateValidation = [
  projectIdBodyValidation(true),
  nullableUuidBodyValidation("milestone_id"),
  nullableUuidBodyValidation("task_type_id"),
  titleValidation(true),
  descriptionValidation(),
  priorityValidation(),
  estimatedHoursValidation(),
  dateTimeValidation("start_date"),
  dateTimeValidation("end_date"),
  dateRangeValidation,
  momNumberValidation(),
  momDateValidation(),
  atLeastOneOf(
    UPDATABLE_FIELDS,
    t("error.default.required", { m: UPDATABLE_FIELDS.join(", ") }),
  ),
];

export const taskChangeStatusValidation = [
  body("task_status_id")
    .exists()
    .withMessage(required("task_status_id"))
    .bail()
    .isUUID()
    .withMessage(mustUUID("task_status_id")),
  body("expected_version")
    .exists()
    .withMessage(required("expected_version"))
    .bail()
    .isInt({ min: 1 })
    .withMessage(t("error.default.invalidFormat", { m: "expected_version" })),
  header("Idempotency-Key")
    .optional()
    .isUUID()
    .withMessage(mustUUID("Idempotency-Key")),
];

export { TASK_UUID_FILTER_FIELDS };