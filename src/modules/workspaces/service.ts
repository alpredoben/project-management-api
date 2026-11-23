import { randomUUID } from "crypto";
import { Workspace } from "../../database/entities/workspace.entity";
import { HTTP_STATUS } from "../../shared/constants";
import {
  AppError,
  existsError,
  notFoundError,
} from "../../shared/utils/error.util";
import i18next from "i18next";
import { WorkspaceMember } from "../../database/entities/workspace_members.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { WorkspaceMemberListQuery } from "../workspace-members/dto";
import { WorkspaceMemberRepository } from "../workspace-members/repository";
import { WorkspaceListQuery } from "./dto";
import { WorkspaceRepository } from "./repository";
import {
  deleteFromStorage,
  uploadToStorageFile,
} from "../../pkg/storageFile";
import logger from "../../shared/utils/logger.util";

type WorkspaceLogoFile = Pick<
  Express.Multer.File,
  "originalname" | "mimetype" | "buffer"
>;

export class WorkspaceService {
  private readonly repository: WorkspaceRepository;
  private readonly workspaceMemberRepository: WorkspaceMemberRepository;

  constructor() {
    this.repository = new WorkspaceRepository();
    this.workspaceMemberRepository = new WorkspaceMemberRepository();
  }

  fetchPagination(query: WorkspaceListQuery) {
    return this.repository.fetchPagination(query);
  }

  async findById(id: string): Promise<Workspace> {
    const workspace = await this.repository.findById(id);
    if (!workspace) throw notFoundError("workspace");
    return workspace;
  }

  async fetchMembers(
    id: string,
    query: WorkspaceMemberListQuery,
  ): Promise<{ data: WorkspaceMember[]; meta: In_API_AttributMeta }> {
    await this.findById(id);
    return this.workspaceMemberRepository.fetchByWorkspaceId(id, query);
  }

  // async addMembers(
  //   id: string,
  //   userIds: string[],
  //   audit: Partial<WorkspaceMember>,
  // ): Promise<void> {
  //   await this.findById(id);
  //   await this.workspaceMemberRepository.addMembers(id, userIds, audit);
  // }

  async create(
    input: Partial<Workspace> & Pick<Workspace, "name" | "slug">,
    file?: WorkspaceLogoFile,
  ): Promise<Workspace> {
    if (!input.slug) {
      throw new AppError(
        i18next.t("error.default.invalid_workspace_name"),
        HTTP_STATUS.BAD_REQUEST,
      );
    }
    if (await this.repository.findBySlug(input.slug)) {
      throw existsError("workspace");
    }

    const logoObjectName = file ? await this.uploadLogo(file) : null;
    try {
      return await this.repository.save(
        this.repository.create({ ...input, logo_url: logoObjectName }),
      );
    } catch (error) {
      if (logoObjectName) await this.removeLogo(logoObjectName);
      if (this.isUniqueConstraintError(error)) {
        throw existsError("workspace");
      }
      throw error;
    }
  }

  async update(
    id: string,
    input: Partial<Workspace>,
    file?: WorkspaceLogoFile,
  ): Promise<Workspace> {
    const workspace = await this.findById(id);

    if (input.name !== undefined && !input.slug) {
      throw new AppError(
        i18next.t("error.default.invalid_workspace_name"),
        HTTP_STATUS.BAD_REQUEST,
      );
    }
    if (
      input.slug !== undefined &&
      input.slug !== workspace.slug &&
      (await this.repository.findBySlug(input.slug))
    ) {
      throw existsError("workspace");
    }

    const previousLogo = workspace.logo_url;
    const uploadedLogo = file ? await this.uploadLogo(file) : undefined;

    if (input.name !== undefined) workspace.name = input.name;
    if (input.slug !== undefined) workspace.slug = input.slug;
    if (uploadedLogo !== undefined) workspace.logo_url = uploadedLogo;

    let updatedWorkspace: Workspace;
    try {
      updatedWorkspace = await this.repository.save({
        ...workspace,
        updated_at: input.updated_at ?? workspace.updated_at,
        updated_by: input.updated_by ?? workspace.updated_by,
      });
    } catch (error) {
      if (uploadedLogo) await this.removeLogo(uploadedLogo);
      if (this.isUniqueConstraintError(error)) {
        throw existsError("workspace");
      }
      throw error;
    }

    if (
      uploadedLogo &&
      previousLogo?.startsWith("workspaces/logos/") &&
      previousLogo !== uploadedLogo
    ) {
      await this.removeLogo(previousLogo);
    }
    return updatedWorkspace;
  }

  async delete(id: string, audit: Partial<Workspace>): Promise<void> {
    const workspace = await this.findById(id);
    await this.repository.softDelete({ ...workspace, ...audit });
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "driverError" in error &&
      typeof error.driverError === "object" &&
      error.driverError !== null &&
      "code" in error.driverError &&
      ["23505", "ER_DUP_ENTRY", 1062].includes(
        error.driverError.code as string | number,
      )
    );
  }

  private async uploadLogo(file: WorkspaceLogoFile): Promise<string> {
    const extension = file.originalname.split(".").pop()?.toLowerCase();
    if (!extension || !["jpg", "jpeg", "png"].includes(extension)) {
      throw new AppError(
        "Logo workspace hanya boleh berupa JPG, JPEG, atau PNG.",
        HTTP_STATUS.BAD_REQUEST,
      );
    }

    const objectName = `workspaces/logos/${randomUUID()}.${extension}`;
    await uploadToStorageFile({
      key: objectName,
      body: file.buffer,
      contentType: file.mimetype,
    });
    return objectName;
  }

  private async removeLogo(objectName: string): Promise<void> {
    try {
      await deleteFromStorage(objectName);
    } catch (error) {
      logger.error(
        `[Workspace] Failed to remove logo '${objectName}': ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}

export const workspaceService = new WorkspaceService();