import { Injectable } from '@nestjs/common';
import { roundAvg } from '../common/dto/index.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { StorageService } from '../storage/storage.service.js';

const itemCardSelect = {
  id: true,
  name: true,
  imageKey: true,
  createdAt: true,
  category: { select: { id: true, name: true } },
} as const;

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async get(userId: string) {
    const [user, categories, items, reviewAgg, recentItems, recentReviews, topReviews] =
      await Promise.all([
        this.prisma.user.findUniqueOrThrow({
          where: { id: userId },
          select: { username: true, createdAt: true },
        }),
        this.prisma.category.count({ where: { userId } }),
        this.prisma.item.count({ where: { category: { userId } } }),
        this.prisma.review.aggregate({
          where: { userId },
          _count: { _all: true },
          _avg: { rating: true },
        }),
        this.prisma.item.findMany({
          where: { category: { userId } },
          orderBy: { createdAt: 'desc' },
          take: 6,
          select: {
            ...itemCardSelect,
            reviews: { where: { userId }, select: { rating: true }, take: 1 },
          },
        }),
        this.prisma.review.findMany({
          where: { userId },
          orderBy: { updatedAt: 'desc' },
          take: 6,
          select: { rating: true, updatedAt: true, item: { select: itemCardSelect } },
        }),
        this.prisma.review.findMany({
          where: { userId },
          orderBy: [{ rating: 'desc' }, { updatedAt: 'desc' }],
          take: 6,
          select: { rating: true, item: { select: itemCardSelect } },
        }),
      ]);

    return {
      user,
      stats: {
        categories,
        items,
        reviews: reviewAgg._count._all,
        unratedItems: items - reviewAgg._count._all,
        averageRating: roundAvg(reviewAgg._avg.rating),
      },
      recentItems: recentItems.map((i) => ({
        id: i.id,
        name: i.name,
        imageUrl: this.storage.toPublicUrl(i.imageKey),
        category: i.category,
        rating: i.reviews[0]?.rating ?? null,
        createdAt: i.createdAt,
      })),
      recentlyRated: recentReviews.map((r) => ({
        id: r.item.id,
        name: r.item.name,
        imageUrl: this.storage.toPublicUrl(r.item.imageKey),
        category: r.item.category,
        rating: r.rating,
        ratedAt: r.updatedAt,
      })),
      topRated: topReviews.map((r) => ({
        id: r.item.id,
        name: r.item.name,
        imageUrl: this.storage.toPublicUrl(r.item.imageKey),
        category: r.item.category,
        rating: r.rating,
      })),
    };
  }
}
