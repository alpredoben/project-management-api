import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { validationMiddleware as validate } from "../../middleware/validation.middleware";
import { TaskController } from "./controller";
import {
  taskChangeStatusValidation,
  taskCreateValidation,
  taskIdValidation,
  taskListValidation,
  taskTrackingValidation,
  taskUpdateValidation,
} from "./validate";

const router = Router();
const controller = new TaskController();

router.get(
  "/list",
  authMiddleware,
  validate(taskListValidation),
  controller.fetchPagination,
);
router.get(
  "/find/:id",
  authMiddleware,
  validate(taskIdValidation),
  controller.findById,
);
router.post(
  "/create",
  authMiddleware,
  validate(taskCreateValidation),
  controller.create,
);
router.put(
  "/update/:id",
  authMiddleware,
  validate([...taskIdValidation, ...taskUpdateValidation]),
  controller.update,
);
router.put(
  "/:id/change-status",
  authMiddleware,
  validate([...taskIdValidation, ...taskChangeStatusValidation]),
  controller.changeStatus,
);
router.delete(
  "/delete/:id",
  authMiddleware,
  validate(taskIdValidation),
  controller.delete,
);

export default router;