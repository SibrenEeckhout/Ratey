import { Module } from '@nestjs/common';
import { ItemsModule } from '../items/items.module.js';

/** Review endpoints live under /items/:id/review and are provided by ItemsModule. */
@Module({ imports: [ItemsModule] })
export class ReviewsModule {}
