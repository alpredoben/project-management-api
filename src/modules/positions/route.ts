import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { validationMiddleware as validate } from "../../middleware/validation.middleware";
import { PositionController } from "./controller";
import {
  positionCreateValidation,
  positionIdValidation,
  positionListValidation,
  positionUpdateValidation,
} from "./validate";

const router = Router();
const controller = new PositionController();

router.get(
  "/list",
  authMiddleware,
  validate(positionListValidation),
  controller.fetchPagination,
);
router.get(
  "/find/:id",
  authMiddleware,
  validate(positionIdValidation),
  controller.findById,
);
router.post(
  "/create",
  authMiddleware,
  validate(positionCreateValidation),
  controller.create,
);
router.put(
  "/update/:id",
  authMiddleware,
  validate([...positionIdValidation, ...positionUpdateValidation]),
  controller.update,
);
router.delete(
  "/delete/:id",
  authMiddleware,
  validate(positionIdValidation),
  controller.delete,
);

export default router;