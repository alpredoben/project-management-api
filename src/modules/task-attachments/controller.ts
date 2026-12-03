import { RequestHandler } from "express";
import { HTTP_STATUS } from "../../shared/constants";
import {
  getStringMessage,
  makeBaseAudit,
  reqIdParam,
} from "../../shared/utils/helper";
import { ResponseAPI } from "../../shared/utils/response-api.util";
import { taskService as service } from "./service";
import { handleList } from "../../shared/utils/controller.util";
import { FilterSortField, TASK_ATTACHMENT_SORT_FIELDS } from "./dto";

export class TaskAttachmentsController {
  fetchPagination = handleList<FilterSortField, "task_id">(
      "task attachment",
      TASK_ATTACHMENT_SORT_FIELDS,
      "created_at",
      (query) => service.fetchPagination(query),
      "DESC",
      ["task_id"],
    );

  addFileAttachment: RequestHandler = async (req, res, next) => {
    try {
      const data = await service.addFileAttachment(
        reqIdParam(req),
        req.file,
        req.body?.description,
        makeBaseAudit(req, "create"),
      );
      ResponseAPI.success(
        res,
        HTTP_STATUS.CREATED,
        getStringMessage(
          req,
          "success.default.fileSaved",
          "Data file berhasil simpan",
        ),
        data,
      );
    } catch (error) {
      next(error);
    }
  };

  deleteFileAttachment: RequestHandler = async (req, res, next) => {
    const taskId = req.params["taskId"] as string;
    const attachmentId = req.params["attachmentId"] as string;
    try {
      const data = await service.deleteFileAttachment(taskId, attachmentId);
      ResponseAPI.success(
        res,
        HTTP_STATUS.OK,
        getStringMessage(
          req,
          "success.default.fileDeleted",
          "Data file berhasil dihapus",
        ),
        data,
      );
    } catch (error) {
      next(error);
    }
  };

  downloadFileAttachment: RequestHandler = async (req, res, next) => {
    const taskId = req.params["taskId"] as string;
    const attachmentId = req.params["attachmentId"] as string;
    try {
      const { fileName, fileType, stream } =
        await service.downloadFileAttachment(taskId, attachmentId);
      res.attachment(fileName);
      res.type(fileType || "application/octet-stream");
      stream.on("error", (error) => {
        if (res.headersSent) {
          res.destroy(error);
          return;
        }
        next(error);
      });
      stream.pipe(res);
    } catch (error) {
      next(error);
    }
  };
}