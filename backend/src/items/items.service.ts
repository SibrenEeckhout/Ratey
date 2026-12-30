import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@ratey/db';
import { CategoriesService } from '../categories/categories.service.js';
import { ReorderDto } from '../common/dto/index.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { StorageService } from '../storage/storage.service.js';
import { CreateItemDto, ItemListQueryDto, UpdateItemDto } from './dto/index.js';

const reviewSelect = {
  id: true,
  rating: true,
  comment: true,
  createdAt: true,
  updatedAt: true,
} as const;

type ItemRow = Prisma.ItemGetPayload<{
  include: { reviews: { select: typeof reviewSelect }; category: { select: { id: true; name: true } } };
}>;

@Injectable()
export class ItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly categories: CategoriesService,
  ) {}

  /** Throws 404 when the item does not exist or belongs to another user's category. */
  async assertOwned(userId: string, itemId: string) {
    const item = await this.prisma.item.findFirst({
      where: { id: itemId, category: { userId } },
      select: { id: true, categoryId: true, imageKey: true },
    });
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }

  async listForCategory(userId: string, categoryId: string, query: ItemListQueryDto) {
    await this.categories.assertOwned(userId, categoryId);

    const where: Prisma.ItemWhereInput = {
      categoryId,
      ...(query.search ? { name: { contains: query.search, mode: 'insensitive' } } : {}),
      ...(query.filter === 'rated' ? { reviews: { some: { userId } } } : {}),
      ...(query.filter === 'unrated' ? { reviews: { none: { userId } } } : {}),
    };

    const rows = await this.prisma.item.findMany({
      where,
      include: {
        reviews: { where: { userId }, select: reviewSelect, take: 1 },
        category: { select: { id: true, name: true } },
      },
      orderBy: this.orderBy(query),
    });

    const items = rows.map((r) => this.toDto(r));
    if (query.sort === 'rating' || query.sort === 'ratedAt') return this.sortByReview(items, query);
    return items;
  }

  async get(userId: string, itemId: string) {
    const row = await this.prisma.item.findFirst({
      where: { id: itemId, category: { userId } },
      include: {
        reviews: { where: { userId }, select: reviewSelect, take: 1 },
        category: { select: { id: true, name: true } },
      },
    });
    if (!row) throw new NotFoundException('Item not found');
    return this.toDto(row);
  }

  async create(userId: string, categoryId: string, dto: CreateItemDto) {
    await this.categories.assertOwned(userId, categoryId);
    this.assertImageKeyOwned(userId, dto.imageKey);
    await this.assertNameAvailable(categoryId, dto.name);

    const last = await this.prisma.item.aggregate({ where: { categoryId }, _max: { sortOrder: true } });
    const row = await this.prisma.item.create({
      data: {
        categoryId,
        name: dto.name,
        description: dto.description ?? null,
        imageKey: dto.imageKey ?? null,
        sortOrder: (last._max.sortOrder ?? -1) + 1,
      },
      include: {
        reviews: { where: { userId }, select: reviewSelect, take: 1 },
        category: { select: { id: true, name: true } },
      },
    });
    return this.toDto(row);
  }

  async update(userId: string, itemId: string, dto: UpdateItemDto) {
    const existing = await this.assertOwned(userId, itemId);
    this.assertImageKeyOwned(userId, dto.imageKey);

    const targetCategoryId = dto.categoryId ?? existing.categoryId;
    if (dto.categoryId && dto.categoryId !== existing.categoryId) {
      await this.categories.assertOwned(userId, dto.categoryId);
    }

    if (dto.name !== undefined || targetCategoryId !== existing.categoryId) {
      const current = await this.prisma.item.findUniqueOrThrow({
        where: { id: itemId },
        select: { name: true },
      });
      await this.assertNameAvailable(targetCategoryId, dto.name ?? current.name, itemId);
    }

    let sortOrder: number | undefined;
    if (targetCategoryId !== existing.categoryId) {
      const last = await this.prisma.item.aggregate({
        where: { categoryId: targetCategoryId },
        _max: { sortOrder: true },
      });
      sortOrder = (last._max.sortOrder ?? -1) + 1;
    }

    const row = await this.prisma.item.update({
      where: { id: itemId },
      data: {
        name: dto.name,
        description: dto.description,
        imageKey: dto.imageKey,
        categoryId: targetCategoryId,
        sortOrder,
      },
      include: {
        reviews: { where: { userId }, select: reviewSelect, take: 1 },
        category: { select: { id: true, name: true } },
      },
    });

    if (dto.imageKey !== undefined && existing.imageKey && existing.imageKey !== dto.imageKey) {
      await this.storage.deleteObject(existing.imageKey);
    }
    return this.toDto(row);
  }

  async remove(userId: string, itemId: string) {
    const existing = await this.assertOwned(userId, itemId);
    // Review removed by ON DELETE CASCADE.
    await this.prisma.item.delete({ where: { id: itemId } });
    await this.storage.deleteObject(existing.imageKey);
  }

  async reorder(userId: string, categoryId: string, dto: ReorderDto) {
    await this.categories.assertOwned(userId, categoryId);
    const owned = await this.prisma.item.findMany({ where: { categoryId }, select: { id: true } });
    const ownedIds = new Set(owned.map((i) => i.id));
    const unique = new Set(dto.ids);
    if (unique.size !== dto.ids.length || dto.ids.some((id) => !ownedIds.has(id))) {
      throw new BadRequestException('ids must be a unique list of item ids in this category');
    }
    if (unique.size !== ownedIds.size) {
      throw new BadRequestException('ids must contain every item exactly once');
    }
    await this.prisma.$transaction(
      dto.ids.map((id, index) => this.prisma.item.update({ where: { id }, data: { sortOrder: index } })),
    );
    return { ok: true };
  }

  private async assertNameAvailable(categoryId: string, name: string, excludeId?: string) {
    const clash = await this.prisma.item.findFirst({
      where: {
        categoryId,
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (clash) throw new ConflictException('An item with this name already exists in this category');
  }

  private assertImageKeyOwned(userId: string, imageKey: string | null | undefined) {
    if (imageKey && !this.storage.keyBelongsToUser(imageKey, userId)) {
      throw new BadRequestException('Invalid image key');
    }
  }

  private orderBy(query: ItemListQueryDto): Prisma.ItemOrderByWithRelationInput[] {
    const dir = query.order ?? 'asc';
    switch (query.sort) {
      case 'name':
        return [{ name: dir }];
      case 'createdAt':
        return [{ createdAt: dir }];
      default:
        return [{ sortOrder: 'asc' }, { createdAt: 'asc' }];
    }
  }

  private sortByReview(items: ReturnType<ItemsService['toDto']>[], query: ItemListQueryDto) {
    const dir = query.order ?? 'desc';
    const sign = dir === 'asc' ? 1 : -1;
    const key = query.sort === 'rating' ? 'rating' : 'ratedAt';
    return [...items].sort((a, b) => {
      // Unrated items always go last regardless of direction.
      if (!a.review && !b.review) return 0;
      if (!a.review) return 1;
      if (!b.review) return -1;
      const av = key === 'rating' ? a.review.rating : a.review.updatedAt.getTime();
      const bv = key === 'rating' ? b.review.rating : b.review.updatedAt.getTime();
      return sign * (av - bv);
    });
  }

  toDto(row: ItemRow) {
    const review = row.reviews[0] ?? null;
    return {
      id: row.id,
      categoryId: row.categoryId,
      category: row.category,
      name: row.name,
      description: row.description,
      imageKey: row.imageKey,
      imageUrl: this.storage.toPublicUrl(row.imageKey),
      sortOrder: row.sortOrder,
      rating: review?.rating ?? null,
      review,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
