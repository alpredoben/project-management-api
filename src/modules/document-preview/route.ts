import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { validationMiddleware as validate } from "../../middleware/validation.middleware";
import { DocumentPreviewController } from "./controller";
import { accessFullUrlValidation } from "./validate";

const router = Router();
const controller = new DocumentPreviewController();

router.get(
  "/access-full-url",
  authMiddleware,
  validate(accessFullUrlValidation),
  controller.accessFullUrl,
);

export default router;
