import { config } from "../../config";
import { HTTP_STATUS } from "../../shared/constants";
import { AppError } from "../../shared/utils/error.util";

export const createPublicUrlExpression = (url: string): string => {
  const filePath = url.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  const pathSegments = filePath.split("/");

  if (
    !filePath ||
    /^https?:\/\//i.test(filePath) ||
    pathSegments.some(
      (segment) => !segment || segment === "." || segment === "..",
    )
  ) {
    throw new AppError(
      "url harus berupa path file relatif yang valid.",
      HTTP_STATUS.BAD_REQUEST,
    );
  }

  const appUrl = new URL(config.app.url);
  if (!appUrl.port) appUrl.port = String(config.app.port);

  const encodedPath = pathSegments.map(encodeURIComponent).join("/");
  const bucketName = encodeURIComponent(config.pkg.storage.bucket_name);

  return new URL(
    `/storage/${bucketName}/${encodedPath}`,
    appUrl.origin,
  ).toString();
};
