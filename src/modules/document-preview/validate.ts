import { query, ValidationChain } from "express-validator";

export const accessFullUrlValidation: ValidationChain[] = [
  query("url")
    .isString()
    .withMessage("url harus berupa teks.")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("url wajib diisi.")
    .bail()
    .isLength({ max: 2048 })
    .withMessage("url maksimal 2048 karakter.")
    .bail()
    .custom((value: string) => !/^https?:\/\//i.test(value))
    .withMessage("url harus berupa path file relatif."),
];
