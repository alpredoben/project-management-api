import { randomUUID } from 'crypto';
import i18next from 'i18next';
import path from 'path';
import {
    deleteFromStorage,
    getStorageFileStream,
    uploadToStorageFile,
} from '../../pkg/storageFile';
import { Task } from '../../database/entities/task.entity';
import { HTTP_STATUS } from '../../shared/constants';
import { AppError, notFoundError } from '../../shared/utils/error.util';
import {
    TASK_ATTACHMENT_DESCRIPTION_MAX,
    TaskAttachmentListQuery,
    TaskFileAttachmentResult,
} from './dto';
import { TaskAttachmentsRepository } from './repository';
import { TASK_ATTACHMENT_FIELD } from './task-upload.middleware';
import { TaskRepository } from '../tasks/repository';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { TaskAttachment } from '../../database/entities';

export class TaskAttachmentsService {
    private readonly repoTask: TaskRepository;
    private readonly repoAttachment: TaskAttachmentsRepository;

    constructor() {
        this.repoTask = new TaskRepository();
        this.repoAttachment = new TaskAttachmentsRepository();
    }

    fetchPagination(
        query: TaskAttachmentListQuery,
    ): Promise<{ data: TaskAttachment[]; meta: In_API_AttributMeta }> {
        return this.repoAttachment.fetchPagination(query);
    }

    async addFileAttachment(
        taskId: string,
        file: Express.Multer.File | undefined,
        description: unknown,
        audit: Partial<Task>,
    ): Promise<TaskFileAttachmentResult> {
        let storedKey: string | null = null;
        try {
            if (!file) {
                throw new AppError(
                    i18next.t('error.default.required', {
                        m: TASK_ATTACHMENT_FIELD,
                        defaultValue: 'file_attachment wajib diisi',
                    }),
                    HTTP_STATUS.BAD_REQUEST,
                );
            }

            let text: string | null = null;
            if (description !== undefined && description !== null) {
                if (typeof description !== 'string') {
                    throw new AppError(
                        i18next.t('error.default.invalidFormat', { m: 'description' }),
                        HTTP_STATUS.BAD_REQUEST,
                    );
                }
                text = description.trim() || null;
                if (text && text.length > TASK_ATTACHMENT_DESCRIPTION_MAX) {
                    throw new AppError(
                        i18next.t('error.default.invalidFormat', { m: 'description' }),
                        HTTP_STATUS.BAD_REQUEST,
                    );
                }
            }

            const task = await this.repoTask.findById(taskId, false);
            if (!task) throw notFoundError('tugas');

            const storedName = `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
            const key = path.posix.join('task-attachments', taskId, storedName);

            await uploadToStorageFile({
                key,
                body: file.buffer,
                contentType: file.mimetype,
            });
            storedKey = key;

            const saved = await this.repoAttachment.createAttachment({
                task_id: taskId,
                description: text,
                file_name: file.originalname.slice(0, 255),
                file_url: key,
                file_size: file.size,
                file_type: file.mimetype.slice(0, 100),
                uploaded_by: audit.created_by ?? undefined,
            });
            return { id: saved.id, description: saved.description };
        } catch (error) {
            if (storedKey) await deleteFromStorage(storedKey).catch(() => undefined);
            throw error;
        }
    }

    /** Hapus record lampiran, lalu file di storage (best-effort). */
    async deleteFileAttachment(
        taskId: string,
        attachmentId: string,
    ): Promise<TaskFileAttachmentResult> {
        const attachment = await this.repoAttachment.findAttachmentById(taskId, attachmentId);
        if (!attachment) throw notFoundError('file');

        await this.repoAttachment.deleteAttachment(attachmentId);
        await deleteFromStorage(attachment.file_url).catch(() => undefined);
        return { id: attachment.id, description: attachment.description };
    }

    async downloadFileAttachment(taskId: string, attachmentId: string) {
        const attachment = await this.repoAttachment.findAttachmentById(taskId, attachmentId);
        if (!attachment) throw notFoundError('file');

        return {
            fileName: attachment.file_name,
            fileType: attachment.file_type,
            stream: getStorageFileStream(attachment.file_url),
        };
    }
}

export const taskService = new TaskAttachmentsService();
