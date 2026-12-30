import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/index.js';
import { ReorderDto } from '../common/dto/index.js';
import { CreateItemDto, ItemListQueryDto } from '../items/dto/index.js';
import { ItemsService } from '../items/items.service.js';
import { CategoriesService } from './categories.service.js';
import { CategoryListQueryDto, CreateCategoryDto, UpdateCategoryDto } from './dto/index.js';

@ApiTags('categories')
@ApiCookieAuth()
@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categories: CategoriesService,
    private readonly items: ItemsService,
  ) {}

  @Get()
  @ApiOkResponse({ description: 'All own categories with item count and average rating' })
  list(@CurrentUser('id') userId: string, @Query() query: CategoryListQueryDto) {
    return this.categories.list(userId, query);
  }

  @Post()
  @ApiCreatedResponse()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateCategoryDto) {
    return this.categories.create(userId, dto);
  }

  @Patch('reorder')
  @ApiOkResponse({ description: 'Persist a new sortOrder for all categories' })
  reorder(@CurrentUser('id') userId: string, @Body() dto: ReorderDto) {
    return this.categories.reorder(userId, dto);
  }

  @Get(':id')
  @ApiOkResponse({ description: 'Category with statistics' })
  get(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.categories.get(userId, id);
  }

  @Patch(':id')
  @ApiOkResponse()
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categories.update(userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Category, its items and reviews removed' })
  remove(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.categories.remove(userId, id);
  }

  @Get(':id/items')
  @ApiOkResponse({ description: 'Items of the category, with the own review inlined' })
  listItems(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ItemListQueryDto,
  ) {
    return this.items.listForCategory(userId, id, query);
  }

  @Post(':id/items')
  @ApiCreatedResponse()
  createItem(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateItemDto,
  ) {
    return this.items.create(userId, id, dto);
  }

  @Patch(':id/items/reorder')
  @ApiOkResponse({ description: 'Persist a new sortOrder for all items in the category' })
  reorderItems(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReorderDto,
  ) {
    return this.items.reorder(userId, id, dto);
  }
}
