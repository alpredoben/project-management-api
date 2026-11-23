import { FindOptionsWhere, IsNull, Repository, UpdateResult } from "typeorm";
import { OpenDataSource } from "../../database/data-source";
import { Position } from "../../database/entities/position.entity";
import { In_API_AttributMeta } from "../../interfaces/responseApi.interface";
import { toPaginationResult } from "../../shared/utils/pagination.util";
import { PositionListQuery } from "./dto";

export class PositionRepository {
  private readonly positions: Repository<Position>;

  constructor() {
    this.positions = OpenDataSource.getRepository(Position);
  }

  async fetchPagination(
    query: PositionListQuery,
  ): Promise<{ data: Position[]; meta: In_API_AttributMeta }> {
    const queryBuilder = this.positions
      .createQueryBuilder("position")
      .select([
        "position.id",
        "position.name",
        "position.slug",
        "position.created_at",
        "position.updated_at",
      ])
      .where(`position.deleted_at IS NULL`);

    if (query.search) {
      queryBuilder.andWhere(
        `(
          LOWER(position.name) LIKE LOWER(:search)
          OR LOWER(position.slug) LIKE LOWER(:search)
        )`,
        { search: `%${query.search}%` },
      );
    }

    const [data, totalItems] = await queryBuilder
      .orderBy(`position.${query.sortBy}`, query.orderBy)
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return toPaginationResult(data, query.page, query.limit, totalItems);
  }

  findById(id: string): Promise<Position | null> {
    return this.positions.findOne({
      where: { id, deleted_at: IsNull() },
      select: {
        id: true,
        name: true,
        slug: true,
        created_at: true,
        updated_at: true,
      },
    });
  }

  findByName(name: string): Promise<Position | null> {
    return this.positions.findOne({ where: { name, deleted_at: IsNull() }, select: ["id"] });
  }

  findBySlug(slug: string): Promise<Position | null> {
    return this.positions.findOne({
      where: { slug, deleted_at: IsNull() },
      select: ["id"],
    });
  }

  create(data: Partial<Position>): Position {
    return this.positions.create(data);
  }

  save(position: Position): Promise<Position> {
    return this.positions.save(position);
  }

  async update(id: string, payload: Partial<Position>): Promise<Position | null> {
    const entity = await this.findById(id);
    if (!entity) return null;
    return this.positions.save(this.positions.merge(entity, payload));
  }

  softDelete(position: Position): Promise<Position> {
    return this.positions.save(position);
  }
}