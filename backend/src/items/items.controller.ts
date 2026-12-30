import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/index.js';
import { CreateReviewDto, UpdateReviewDto } from '../reviews/dto/index.js';
import { ReviewsService } from '../reviews/reviews.service.js';
import { UpdateItemDto } from './dto/index.js';
import { ItemsService } from './items.service.js';

@ApiTags('items')
@ApiCookieAuth()
@Controller('items')
export class ItemsController {
  constructor(
    private readonly items: ItemsService,
    private readonly reviews: ReviewsService,
  ) {}

  @Get(':id')
  @ApiOkResponse({ description: 'Item with category and own review' })
  get(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.items.get(userId, id);
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Update fields and/or move to another own category via categoryId' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateItemDto,
  ) {
    return this.items.update(userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Item and its review removed' })
  remove(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.items.remove(userId, id);
  }

  @Get(':id/review')
  @ApiOkResponse()
  getReview(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.get(userId, id);
  }

  @Post(':id/review')
  @ApiCreatedResponse({ description: 'Returns the updated item' })
  createReview(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.create(userId, id, dto);
  }

  @Patch(':id/review')
  @ApiOkResponse({ description: 'Returns the updated item' })
  updateReview(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviews.update(userId, id, dto);
  }

  @Delete(':id/review')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Review removed; item remains' })
  removeReview(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.reviews.remove(userId, id);
  }
}
