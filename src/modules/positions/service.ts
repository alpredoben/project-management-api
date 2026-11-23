import { IsNull } from "typeorm";
import { Position } from "../../database/entities/position.entity";
import {
  badError,
  existsError,
  notFoundError,
} from "../../shared/utils/error.util";
import { createSlug } from "../../shared/utils/helper";
import { PositionListQuery } from "./dto";
import { PositionRepository } from "./repository";

export class PositionService {
  private readonly repository: PositionRepository;

  constructor() {
    this.repository = new PositionRepository();
  }

  fetchPagination(query: PositionListQuery) {
    return this.repository.fetchPagination(query);
  }

  async findById(id: string): Promise<Position> {
    const position = await this.repository.findById(id);
    if (!position) throw notFoundError("position");
    return position;
  }

  async create(input: Partial<Position>): Promise<Position> {
    if (input.name !== undefined) {
      const name = input.name.trim();
      if (name.length === 0) throw badError("position");

      const found = await this.repository.findByName(name);
      if (found) throw existsError("position");

      input.name = name;
      input.slug = createSlug(name);
      if (!input.slug) throw badError("position");
    }

    try {
      return await this.repository.save(this.repository.create(input));
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw existsError("position");
      }
      throw error;
    }
  }

  async update(id: string, input: Partial<Position>): Promise<Position> {
    const found = await this.findById(id);

    let payload: Partial<Position> = {
      updated_at: input.updated_at ?? new Date(),
      updated_by: input.updated_by ?? found.updated_by
    }

    if (input.name !== undefined) {
      const name = input.name.trim();
      if (name.length === 0) throw badError("position");

      const slug = createSlug(name);
      if (!slug) throw badError("position");

      if (name !== found.name) {
        const existingName = await this.repository.findByName(name);
        if (existingName && existingName.id !== found.id) {
          throw existsError("position");
        }
      }

      if (slug !== found.slug) {
        const existingSlug = await this.repository.findBySlug(slug);
        if (existingSlug && existingSlug.id !== found.id) {
          throw existsError("position");
        }
      }

      payload.name = name;
      payload.slug = slug;
    }

    let updated: Position | null;
    try {
      updated = await this.repository.update(id, payload);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw existsError("position");
      }
      throw error;
    }

    if (!updated) throw notFoundError("position");
    return updated;
  }
  async delete(
    id: string,
    audit: Partial<Position>,
  ): Promise<{ id: string; name: string }> {
    const result = await this.findById(id);
    await this.repository.softDelete({ ...result, ...audit });
    return { id: result.id, name: result.name };
  }

  private isUniqueConstraintError(error: unknown): boolean {
    if (typeof error !== "object" || error === null) return false;

    const codes: unknown[] = [];
    if ("code" in error) codes.push(error.code);
    if (
      "driverError" in error &&
      typeof error.driverError === "object" &&
      error.driverError !== null &&
      "code" in error.driverError
    ) {
      codes.push(error.driverError.code);
    }

    return codes.some((code) =>
      ["23505", "ER_DUP_ENTRY", 1062].includes(code as string | number),
    );
  }
}

export const positionService = new PositionService();
