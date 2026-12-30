import { Module } from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service.js';
import { ReviewsService } from '../reviews/reviews.service.js';
import { ItemsController } from './items.controller.js';
import { ItemsService } from './items.service.js';

@Module({
  controllers: [ItemsController],
  providers: [ItemsService, CategoriesService, ReviewsService],
  exports: [ItemsService, ReviewsService],
})
export class ItemsModule {}
