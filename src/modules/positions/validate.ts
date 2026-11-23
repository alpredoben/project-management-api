import { body, param } from "express-validator";
import { POSITION_SORT_FIELDS } from "./dto";
import {
  atLeastOneOf,
  listQueryValidation,
  maxLength,
  mustText,
  mustUUID,
  required,
  t,
} from "../../shared/utils/validation.util";

const textFieldValidation = (
  field: "name" | "slug",
  optional = false,
) => {
  const validation = body(field);
  if (optional) validation.optional();
  else validation.exists().withMessage(required(field)).bail();
  return validation
    .isString()
    .withMessage(mustText(field))
    .bail()
    .trim()
    .notEmpty()
    .withMessage(required(field))
    .isLength({ max: 150 })
    .withMessage(maxLength(field, 150));
};

export const positionListValidation = listQueryValidation(
  POSITION_SORT_FIELDS,
);

export const positionIdValidation = [
  param("id").isUUID().withMessage(mustUUID("id")),
];

export const positionCreateValidation = [
  textFieldValidation("name"),
];

export const positionUpdateValidation = [
  textFieldValidation("name", true),
  atLeastOneOf(
    ["name"],
    t("error.default.required", { m: "name" }),
  ),
];