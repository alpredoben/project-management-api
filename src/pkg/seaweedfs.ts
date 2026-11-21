import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
  type PutObjectCommandInput,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config";

const endpoint = config.pkg.seaweedfs.endpoint.private ??  `http://${config.pkg.seaweedfs.endpoint.private ?? "pm-seaweedfs-dev"}:${config.pkg.seaweedfs.port ?? "8333"}`;

const accessKeyId = config.pkg.seaweedfs.credential.user ?? "";
const secretAccessKey = config.pkg.seaweedfs.credential.password ?? "";
const region = config.pkg.seaweedfs.region || "us-east-1";
const defaultBucket = config.pkg.seaweedfs.bucket ?? "pm-bucket-dev";

export const seaweedClient = new S3Client({
  region,
  endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

export async function ensureSeaweedBucket(bucket: string = defaultBucket): Promise<void> {
  try {
    await seaweedClient.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await seaweedClient.send(new CreateBucketCommand({ Bucket: bucket }));
  }
}

export interface UploadSeaweedParams {
  key: string;
  body: PutObjectCommandInput["Body"];
  contentType?: string;
  bucket?: string;
  metadata?: Record<string, string>;
}

export async function uploadToSeaweed({
  key,
  body,
  contentType,
  bucket = defaultBucket,
  metadata,
}: UploadSeaweedParams): Promise<{ bucket: string; key: string; etag?: string }> {
  await ensureSeaweedBucket(bucket);

  const response = await seaweedClient.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      Metadata: metadata,
    }),
  );

  return {
    bucket,
    key,
    etag: response.ETag,
  };
}

export async function getSeaweedObjectStream(
  key: string,
  bucket: string = defaultBucket,
) {
  const response = await seaweedClient.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );

  return response.Body;
}

export async function getSeaweedPresignedUrl(
  key: string,
  expiresInSeconds = 3600,
  bucket: string = defaultBucket,
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  return getSignedUrl(seaweedClient, command, { expiresIn: expiresInSeconds });
}

export async function deleteFromSeaweed(
  key: string,
  bucket: string = defaultBucket,
): Promise<void> {
  await seaweedClient.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
}