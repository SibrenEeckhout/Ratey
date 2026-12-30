import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@ratey/db';
import { ReorderDto, roundAvg } from '../common/dto/index.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { StorageService } from '../storage/storage.service.js';
import { CategoryListQueryDto, CreateCategoryDto, UpdateCategoryDto } from './dto/index.js';

export interface CategorySummary {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  sortOrder: number;
  itemCount: number;
  ratedCount: number;
  averageRating: number | null;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /** Throws 404 when the category does not exist or belongs to someone else. */
  async assertOwned(userId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, userId },
      select: { id: true, imageKey: true },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async list(userId: string, query: CategoryListQueryDto): Promise<CategorySummary[]> {
    const where: Prisma.CategoryWhereInput = {
      userId,
      ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}),
    };

    const categories = await this.prisma.category.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    if (categories.length === 0) return [];

    const ids = categories.map((c) => c.id);
    const [itemCounts, ratingAgg] = await Promise.all([
      this.prisma.item.groupBy({
        by: ['categoryId'],
        where: { categoryId: { in: ids } },
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<Array<{ categoryId: string; avg: number | null; rated: bigint }>>`
        SELECT i."categoryId", AVG(r."rating")::float AS avg, COUNT(r."id") AS rated
        FROM "reviews" r
        JOIN "items" i ON i."id" = r."itemId"
        WHERE i."categoryId" IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
          AND r."userId" = ${userId}::uuid
        GROUP BY i."categoryId"
      `,
    ]);

    const countMap = new Map(itemCounts.map((r) => [r.categoryId, r._count._all]));
    const ratingMap = new Map(
      ratingAgg.map((r) => [r.categoryId, { avg: r.avg, rated: Number(r.rated) }]),
    );

    const result = categories.map((c) => this.toSummary(c, countMap.get(c.id) ?? 0, ratingMap.get(c.id)));
    return this.sortSummaries(result, query);
  }

  async get(userId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({ where: { id: categoryId, userId } });
    if (!category) throw new NotFoundException('Category not found');

    const [itemCount, agg, extremes] = await Promise.all([
      this.prisma.item.count({ where: { categoryId } }),
      this.prisma.review.aggregate({
        where: { userId, item: { categoryId } },
        _avg: { rating: true },
        _count: { _all: true },
        _max: { rating: true },
        _min: { rating: true },
      }),
      this.prisma.review.findMany({
        where: { userId, item: { categoryId } },
        orderBy: { rating: 'desc' },
        take: 1,
        select: { rating: true, item: { select: { id: true, name: true } } },
      }),
    ]);

    return {
      ...this.toSummary(category, itemCount, { avg: agg._avg.rating, rated: agg._count._all }),
      stats: {
        itemCount,
        ratedCount: agg._count._all,
        unratedCount: itemCount - agg._count._all,
        averageRating: roundAvg(agg._avg.rating),
        highestRating: agg._max.rating,
        lowestRating: agg._min.rating,
        topItem: extremes[0] ? { ...extremes[0].item, rating: extremes[0].rating } : null,
      },
    };
  }

  async create(userId: string, dto: CreateCategoryDto) {
    this.assertImageKeyOwned(userId, dto.imageKey);
    const last = await this.prisma.category.aggregate({ where: { userId }, _max: { sortOrder: true } });
    const category = await this.prisma.category.create({
      data: {
        userId,
        name: dto.name,
        description: dto.description ?? null,
        icon: dto.icon ?? null,
        color: dto.color ?? null,
        imageKey: dto.imageKey ?? null,
        sortOrder: (last._max.sortOrder ?? -1) + 1,
      },
    });
    return this.toSummary(category, 0, undefined);
  }

  async update(userId: string, categoryId: string, dto: UpdateCategoryDto) {
    const existing = await this.assertOwned(userId, categoryId);
    this.assertImageKeyOwned(userId, dto.imageKey);

    const category = await this.prisma.category.update({
      where: { id: categoryId },
      data: {
        name: dto.name,
        description: dto.description,
        icon: dto.icon,
        color: dto.color,
        imageKey: dto.imageKey,
      },
    });

    if (dto.imageKey !== undefined && existing.imageKey && existing.imageKey !== dto.imageKey) {
      await this.storage.deleteObject(existing.imageKey);
    }
    return this.get(userId, categoryId);
  }

  async remove(userId: string, categoryId: string) {
    const existing = await this.assertOwned(userId, categoryId);
    const items = await this.prisma.item.findMany({
      where: { categoryId },
      select: { imageKey: true },
    });
    // Items and reviews are removed by ON DELETE CASCADE.
    await this.prisma.category.delete({ where: { id: categoryId } });
    await this.storage.deleteObjects([existing.imageKey, ...items.map((i) => i.imageKey)]);
  }

  async reorder(userId: string, dto: ReorderDto) {
    const owned = await this.prisma.category.findMany({ where: { userId }, select: { id: true } });
    const ownedIds = new Set(owned.map((c) => c.id));
    const unique = new Set(dto.ids);
    if (unique.size !== dto.ids.length || dto.ids.some((id) => !ownedIds.has(id))) {
      throw new BadRequestException('ids must be a unique list of your own category ids');
    }
    if (unique.size !== ownedIds.size) {
      throw new BadRequestException('ids must contain every category exactly once');
    }
    await this.prisma.$transaction(
      dto.ids.map((id, index) =>
        this.prisma.category.update({ where: { id }, data: { sortOrder: index } }),
      ),
    );
    return { ok: true };
  }

  private assertImageKeyOwned(userId: string, imageKey: string | null | undefined) {
    if (imageKey && !this.storage.keyBelongsToUser(imageKey, userId)) {
      throw new BadRequestException('Invalid image key');
    }
  }

  private toSummary(
    c: {
      id: string;
      name: string;
      description: string | null;
      icon: string | null;
      color: string | null;
      imageKey: string | null;
      sortOrder: number;
      createdAt: Date;
      updatedAt: Date;
    },
    itemCount: number,
    rating: { avg: number | null; rated: number } | undefined,
  ): CategorySummary {
    return {
      id: c.id,
      name: c.name,
      description: c.description,
      icon: c.icon,
      color: c.color,
      imageKey: c.imageKey,
      imageUrl: this.storage.toPublicUrl(c.imageKey),
      sortOrder: c.sortOrder,
      itemCount,
      ratedCount: rating?.rated ?? 0,
      averageRating: roundAvg(rating?.avg ?? null),
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }

  private sortSummaries(list: CategorySummary[], query: CategoryListQueryDto) {
    const sort = query.sort ?? 'sortOrder';
    const dir = query.order ?? (sort === 'averageRating' || sort === 'itemCount' ? 'desc' : 'asc');
    const sign = dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sort) {
        case 'name':
          return sign * a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        case 'createdAt':
          return sign * (a.createdAt.getTime() - b.createdAt.getTime());
        case 'itemCount':
          return sign * (a.itemCount - b.itemCount);
        case 'averageRating': {
          // Unrated categories always go last regardless of direction.
          if (a.averageRating === null && b.averageRating === null) return 0;
          if (a.averageRating === null) return 1;
          if (b.averageRating === null) return -1;
          return sign * (a.averageRating - b.averageRating);
        }
        default:
          return sign * (a.sortOrder - b.sortOrder);
      }
    });
  }
}
