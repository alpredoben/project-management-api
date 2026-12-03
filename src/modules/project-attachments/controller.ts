import { RequestHandler } from "express";
import { HTTP_STATUS } from "../../shared/constants";
import {
  getStringMessage,
  makeBaseAudit,
  reqIdParam,
} from "../../shared/utils/helper";
import { ResponseAPI } from "../../shared/utils/response-api.util";
import { projectService as service } from "./service";
import { handleList } from "../../shared/utils/controller.util";
import { FilterSortField, PROJECT_ATTACHMENT_SORT_FIELDS } from "./dto";

export class ProjectAttachmentsController {
  fetchPagination = handleList<FilterSortField, "project_id">(
      "project attachment",
      PROJECT_ATTACHMENT_SORT_FIELDS,
      "created_at",
      (query) => service.fetchPagination(query),
      "DESC",
      ["project_id"],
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
    const projectId = req.params["projectId"] as string;
    const attachmentId = req.params["attachmentId"] as string;
    try {
      const data = await service.deleteFileAttachment(projectId, attachmentId);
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
    const projectId = req.params["projectId"] as string;
    const attachmentId = req.params["attachmentId"] as string;
    try {
      const { fileName, fileType, stream } =
        await service.downloadFileAttachment(projectId, attachmentId);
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