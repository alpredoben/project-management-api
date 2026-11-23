import { HTTP_STATUS } from "../../shared/constants";
import { handle } from "../../shared/utils/controller.util";
import { AppError } from "../../shared/utils/error.util";
import { createPublicUrlExpression } from "./service";

export class DocumentPreviewController {
  accessFullUrl = handle(
    HTTP_STATUS.OK,
    "retrieved",
    "public URL",
    async (req) => {
      const url = req.query["url"];
      if (typeof url !== "string") {
        throw new AppError("url harus berupa teks.", HTTP_STATUS.BAD_REQUEST);
      }

      return { url: createPublicUrlExpression(url) };
    },
  );
}
