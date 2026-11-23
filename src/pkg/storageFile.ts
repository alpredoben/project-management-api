import { createReadStream, type ReadStream } from "fs";
import { mkdir, rm, writeFile } from "fs/promises";
import path from "path";
import { config } from "../config";

const storageRoot = path.resolve(
  process.cwd(),
  "src",
  config.pkg.storage.root_path,
);
const defaultBucket = config.pkg.storage.bucket_name;

export function getStorageRootPath(): string {
  return storageRoot;
}

export interface UploadStorageFileParams {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType?: string;
  bucket?: string;
  metadata?: Record<string, string>;
}

function getBucketPath(bucket: string): string {
  if (
    !bucket ||
    bucket === "." ||
    bucket === ".." ||
    bucket.includes("/") ||
    bucket.includes("\\")
  ) {
    throw new Error("Storage bucket name is invalid.");
  }

  return path.resolve(storageRoot, bucket);
}

function getObjectPath(key: string, bucket: string = defaultBucket): string {
  if (!key || path.isAbsolute(key)) {
    throw new Error("Storage file key is invalid.");
  }

  const bucketPath = getBucketPath(bucket);
  const objectPath = path.resolve(bucketPath, key);
  const relativePath = path.relative(bucketPath, objectPath);
  if (
    !relativePath ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Storage file key is invalid.");
  }

  return objectPath;
}

export async function ensureStorageBucket(
  bucket: string = defaultBucket,
): Promise<void> {
  await mkdir(getBucketPath(bucket), { recursive: true });
}

export async function uploadToStorageFile({
  key,
  body,
  bucket = defaultBucket,
}: UploadStorageFileParams): Promise<{ bucket: string; key: string }> {
  const objectPath = getObjectPath(key, bucket);
  await ensureStorageBucket(bucket);
  await mkdir(path.dirname(objectPath), { recursive: true });
  await writeFile(objectPath, body);

  return { bucket, key };
}

export function getStorageFileStream(
  key: string,
  bucket: string = defaultBucket,
): ReadStream {
  return createReadStream(getObjectPath(key, bucket));
}

export function getStorageFilePath(
  key: string,
  bucket: string = defaultBucket,
): string {
  return getObjectPath(key, bucket);
}

export async function deleteFromStorage(
  key: string,
  bucket: string = defaultBucket,
): Promise<void> {
  await rm(getObjectPath(key, bucket), { force: true });
}
