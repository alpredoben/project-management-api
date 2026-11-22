import { Channel, ConsumeMessage } from "amqplib";
import { rabbitMQService } from "../../pkg/rabbitmq";
import { LIST_QUEUE } from "../../shared/constants";
import logger from "../../shared/utils/logger.util";
import { SmtpMailPublisher } from "../publisher/smtp-mail.publisher";
import {  In_DTO_UploadFileProperties } from "../../interfaces/dto.interface";
import { mailService, MailService } from "../../pkg/smtp";
import {
  createPasswordResetUrl,
  createVerificationUrl,
} from "../../shared/utils/helper";
import {
  deleteFromStorage,
  uploadToStorageFile,
} from "../../pkg/storageFile";
import { OpenDataSource } from "../../database/data-source";
import { User } from "../../database/entities/user.entity";
import { Task } from "../../database/entities/task.entity";
import { TaskAdditionalAttachment } from "../../database/entities/task_additional_attachments.entity";

const { QUEUE, EXCHANGE, ROUTING_KEY, CHANNEL } = LIST_QUEUE.UPLOAD_FILE;

export class UploadFileSubscriber {
  private static channel: Channel | null = null;
  private static LOG_TITLE: string = "Upload File | Subscriber";
  constructor() {}

  public static async listen(): Promise<void> {
    try {
      this.channel = await rabbitMQService.createChannel(CHANNEL);
      await SmtpMailPublisher.setupTopology();
      await this.channel.prefetch(1);

      logger.info(
        `[${this.LOG_TITLE}] Wait message on channel ${CHANNEL}, queue ${QUEUE} (exchange: ${EXCHANGE}, routingKey: ${ROUTING_KEY})...`,
      );

      await this.channel.consume(
        QUEUE,
        async (msg: ConsumeMessage | null) => {
          if (!msg) return;

          try {
            const payload: In_DTO_UploadFileProperties = JSON.parse(
              msg.content.toString(),
            );
            await UploadFileSubscriber.executeUploadFileService(payload);
            UploadFileSubscriber.safeAck(msg);
          } catch (error: any) {
            logger.error(
              `[${this.LOG_TITLE}] Failed message processing: ${error.message}`,
              { stack: error.stack },
            );
            UploadFileSubscriber.safeNack(msg);
          }
        },
        { noAck: false },
      );
    } catch (error: Error | any) {
      logger.error(
        `[${this.LOG_TITLE}] Failed to start subscriber: ${error.message}`,
        { stack: error.stack },
      );
      throw error;
    }
  }

  public static async executeUploadFileService(
    payload: In_DTO_UploadFileProperties,
  ): Promise<void> {
    switch (payload.label) {
      case "user-avatar":
        await this.uploadUserAvatar(payload);
        break;
      case "task-attachment":
        await this.uploadTaskAttachment(payload);
        break;
      default:
        throw new Error("Unsupported upload file label.");
    }
  }

  private static async uploadUserAvatar(
    payload: In_DTO_UploadFileProperties,
  ): Promise<void> {
    const data = this.validateUploadPayload(payload);
    const users = OpenDataSource.getRepository(User);
    const user = await users.findOne({
      where: { id: data.user_id, is_active: true },
    });
    if (!user) throw new Error("Active user for avatar upload was not found.");

    const buffer = this.decodeFile(data.content_base64, data.file_size);
    await uploadToStorageFile({
      key: data.object_name,
      body: buffer,
      contentType: data.file_type,
    });

    try {
      const result = await users
        .createQueryBuilder()
        .update(User)
        .set({
          avatar_url: data.object_name,
          updated_at: new Date(),
          ...(data.uploaded_by_id
            ? { updated_by: data.uploaded_by_id }
            : {}),
        })
        .where(
          `"id" = :userId AND "is_active" = TRUE AND "deleted_at" IS NULL`,
          { userId: data.user_id },
        )
        .execute();
      if (result.affected !== 1) {
        throw new Error("Active user for avatar upload was not found.");
      }
    } catch (error) {
      await this.removeUploadedFile(data.object_name);
      throw error;
    }
  }

  private static async uploadTaskAttachment(
    payload: In_DTO_UploadFileProperties,
  ): Promise<void> {
    const data = this.validateUploadPayload(payload);
    if (!data.task_id) throw new Error("task_id is required for task attachments.");
    const tasks = OpenDataSource.getRepository(Task);
    if (!(await tasks.findOne({ where: { id: data.task_id } }))) {
      throw new Error("Task for attachment upload was not found.");
    }

    const buffer = this.decodeFile(data.content_base64, data.file_size);
    await uploadToStorageFile({
      key: data.object_name,
      body: buffer,
      contentType: data.file_type,
    });

    const attachments = OpenDataSource.getRepository(TaskAdditionalAttachment);
    const attachmentData: Partial<TaskAdditionalAttachment> = {
      task_id: data.task_id,
      file_name: data.file_name,
      file_url: data.object_name,
      file_size: data.file_size,
      file_type: data.file_type,
    };
    if (data.uploaded_by_id) {
      attachmentData.uploaded_by_id = data.uploaded_by_id;
      attachmentData.created_by = data.uploaded_by_id;
      attachmentData.updated_by = data.uploaded_by_id;
    }
    const attachment = attachments.create(attachmentData);

    try {
      await attachments.save(attachment);
    } catch (error) {
      await this.removeUploadedFile(data.object_name);
      throw error;
    }
  }

  private static validateUploadPayload(
    payload: In_DTO_UploadFileProperties,
  ): In_DTO_UploadFileProperties["data"] {
    const data = payload.data;
    if (
      !data.user_id ||
      !data.object_name ||
      !data.file_name ||
      !data.file_type ||
      !Number.isInteger(data.file_size) ||
      data.file_size <= 0 ||
      !data.content_base64
    ) {
      throw new Error("Upload payload is incomplete or invalid.");
    }
    if (
      payload.label === "user-avatar" &&
      (!data.object_name.startsWith(`users/${data.user_id}/avatars/`) ||
        !["image/jpeg", "image/png"].includes(data.file_type) ||
        data.file_size > 5 * 1024 * 1024)
    ) {
      throw new Error("Avatar upload payload is invalid.");
    }
    return data;
  }

  private static decodeFile(content: string, expectedSize: number): Buffer {
    const buffer = Buffer.from(content, "base64");
    if (buffer.length !== expectedSize) {
      throw new Error("Upload payload file size does not match.");
    }
    return buffer;
  }

  private static async removeUploadedFile(objectName: string): Promise<void> {
    try {
      await deleteFromStorage(objectName);
    } catch (error) {
      logger.error(
        `[${this.LOG_TITLE}] Failed to clean up uploaded file: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private static safeAck(msg: ConsumeMessage): void {
    try {
      this.channel?.ack(msg);
    } catch (ackErr: any) {
      logger.error(
        `[${this.LOG_TITLE}] Failed to ack message (channel likely closed): ${ackErr.message}`,
      );
    }
  }

  private static safeNack(msg: ConsumeMessage): void {
    try {
      this.channel?.nack(msg, false, false);
    } catch (nackErr: any) {
      logger.error(
        `[${this.LOG_TITLE}] Failed to nack message (channel likely closed): ${nackErr.message}`,
      );
    }
  }
}