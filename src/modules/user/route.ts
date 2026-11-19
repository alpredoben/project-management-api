import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { validationMiddleware as validate } from "../../middleware/validation.middleware";
import { UserController } from "./controller";
import {
  userCreateValidation,
  userIdValidation,
  userListValidation,
  userSetRolesValidation,
  userUpdateValidation,
} from "./validate";

const router = Router();
const controller = new UserController();

router.get("/list", authMiddleware, validate(userListValidation), controller.fetchPagination);
router.get("/find/:id", authMiddleware, validate(userIdValidation), controller.findById);
router.post("/create", authMiddleware, validate(userCreateValidation), controller.create);
router.put(
  "/update/:id",
  authMiddleware,
  validate([...userIdValidation, ...userUpdateValidation]),
  controller.update,
);
router.delete("/delete/:id", authMiddleware, validate(userIdValidation), controller.delete);
router.put(
  "/:id/insert-roles",
  authMiddleware,
  validate([...userIdValidation, ...userSetRolesValidation]),
  controller.setRoles,
);


export default router;
