import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { validationMiddleware as validate } from "../../middleware/validation.middleware";
import { ProjectAttachmentsController } from "./controller";
import { uploadAttachment } from "./upload.middleware";
import {
  attachmentListValidation,
  attachmentUploadValidation,
  attachmentValidation,
} from "./validate";

const router = Router();
const controller = new ProjectAttachmentsController();

router.get(
  "/list",
  authMiddleware,
  validate(attachmentListValidation),
  controller.fetchPagination,
);

router.post(
  "/project/:id/file-attachment",
  authMiddleware,
  validate(attachmentUploadValidation),
  uploadAttachment,
  controller.addFileAttachment,
);

router.delete(
  "/project/:projectId/file-attachment/:attachmentId",
  authMiddleware,
  validate(attachmentValidation),
  controller.deleteFileAttachment,
);

router.get(
  "/project/:projectId/file-attachment/:attachmentId",
  authMiddleware,
  validate(attachmentValidation),
  controller.downloadFileAttachment,
);

export default router;