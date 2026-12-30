import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ItemsService } from '../items/items.service.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { CreateReviewDto, UpdateReviewDto } from './dto/index.js';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly items: ItemsService,
  ) {}

  async get(userId: string, itemId: string) {
    await this.items.assertOwned(userId, itemId);
    const review = await this.prisma.review.findUnique({
      where: { userId_itemId: { userId, itemId } },
    });
    if (!review) throw new NotFoundException('No review for this item yet');
    return review;
  }

  async create(userId: string, itemId: string, dto: CreateReviewDto) {
    await this.items.assertOwned(userId, itemId);
    const existing = await this.prisma.review.findUnique({
      where: { userId_itemId: { userId, itemId } },
      select: { id: true },
    });
    if (existing) throw new ConflictException('This item already has a review; use PATCH to update it');

    await this.prisma.review.create({
      data: { userId, itemId, rating: dto.rating, comment: dto.comment ?? null },
    });
    return this.items.get(userId, itemId);
  }

  async update(userId: string, itemId: string, dto: UpdateReviewDto) {
    await this.items.assertOwned(userId, itemId);
    const existing = await this.prisma.review.findUnique({
      where: { userId_itemId: { userId, itemId } },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('No review for this item yet');

    await this.prisma.review.update({
      where: { id: existing.id },
      data: { rating: dto.rating, comment: dto.comment },
    });
    return this.items.get(userId, itemId);
  }

  async remove(userId: string, itemId: string) {
    await this.items.assertOwned(userId, itemId);
    const deleted = await this.prisma.review.deleteMany({ where: { userId, itemId } });
    if (deleted.count === 0) throw new NotFoundException('No review for this item yet');
  }
}
