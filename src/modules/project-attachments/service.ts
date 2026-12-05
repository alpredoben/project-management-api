import { randomUUID } from 'crypto';
import i18next from 'i18next';
import path from 'path';
import {
    deleteFromStorage,
    getStorageFileStream,
    uploadToStorageFile,
} from '../../pkg/storageFile';
import { HTTP_STATUS } from '../../shared/constants';
import { AppError, notFoundError } from '../../shared/utils/error.util';
import {
    PROJECT_ATTACHMENT_DESCRIPTION_MAX,
    ProjectAttachmentListQuery,
    ProjectFileAttachmentResult,
} from './dto';
import { PROJECT_ATTACHMENT_FIELD } from './upload.middleware';
import { In_API_AttributMeta } from '../../interfaces/responseApi.interface';
import { Project } from '../../database/entities/project.entity';
import { ProjectRepository } from '../projects/repository';
import { ProjectAttachmentsRepository } from './repository';
import { ProjectAttachment } from '../../database/entities';

export class ProjectAttachmentsService {
    private readonly repoProject: ProjectRepository;
    private readonly repoAttachment: ProjectAttachmentsRepository;

    constructor() {
        this.repoProject = new ProjectRepository();
        this.repoAttachment = new ProjectAttachmentsRepository();
    }

    fetchPagination(
        query: ProjectAttachmentListQuery,
    ): Promise<{ data: ProjectAttachment[]; meta: In_API_AttributMeta }> {
        return this.repoAttachment.fetchPagination(query);
    }

    async addFileAttachment(
        projectId: string,
        file: Express.Multer.File | undefined,
        description: unknown,
        audit: Partial<Project>,
    ): Promise<ProjectFileAttachmentResult> {
        let storedKey: string | null = null;
        try {
            if (!file) {
                throw new AppError(
                    i18next.t('error.default.required', {
                        m: PROJECT_ATTACHMENT_FIELD,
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
                if (text && text.length > PROJECT_ATTACHMENT_DESCRIPTION_MAX) {
                    throw new AppError(
                        i18next.t('error.default.invalidFormat', { m: 'description' }),
                        HTTP_STATUS.BAD_REQUEST,
                    );
                }
            }

            const project = await this.repoProject.findById(projectId, false);
            if (!project) throw notFoundError('tugas');

            const storedName = `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
            const key = path.posix.join('project-attachments', projectId, storedName);

            await uploadToStorageFile({
                key,
                body: file.buffer,
                contentType: file.mimetype,
            });
            storedKey = key;

            const saved = await this.repoAttachment.createAttachment({
                project_id: projectId,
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
        projectId: string,
        attachmentId: string,
    ): Promise<ProjectFileAttachmentResult> {
        const attachment = await this.repoAttachment.findAttachmentById(projectId, attachmentId);
        if (!attachment) throw notFoundError('file');

        await this.repoAttachment.deleteAttachment(attachmentId);
        await deleteFromStorage(attachment.file_url).catch(() => undefined);
        return { id: attachment.id, description: attachment.description };
    }

    async downloadFileAttachment(projectId: string, attachmentId: string) {
        const attachment = await this.repoAttachment.findAttachmentById(projectId, attachmentId);
        if (!attachment) throw notFoundError('file');

        return {
            fileName: attachment.file_name,
            fileType: attachment.file_type,
            stream: getStorageFileStream(attachment.file_url),
        };
    }
}

export const projectService = new ProjectAttachmentsService();
