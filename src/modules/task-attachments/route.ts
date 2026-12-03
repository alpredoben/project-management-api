import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { validationMiddleware as validate } from "../../middleware/validation.middleware";
import { TaskAttachmentsController } from "./controller";
import { uploadTaskAttachment } from "./task-upload.middleware";
import {
  taskAttachmentListValidation,
  taskAttachmentUploadValidation,
  taskAttachmentValidation,
} from "./validate";

const router = Router();
const controller = new TaskAttachmentsController();

router.get(
  "/list",
  authMiddleware,
  validate(taskAttachmentListValidation),
  controller.fetchPagination,
);

router.post(
  "/task/:id/file-attachment",
  authMiddleware,
  validate(taskAttachmentUploadValidation),
  uploadTaskAttachment,
  controller.addFileAttachment,
);

router.delete(
  "/task/:taskId/file-attachment/:attachmentId",
  authMiddleware,
  validate(taskAttachmentValidation),
  controller.deleteFileAttachment,
);

router.get(
  "/task/:taskId/file-attachment/:attachmentId",
  authMiddleware,
  validate(taskAttachmentValidation),
  controller.downloadFileAttachment,
);

export default router;