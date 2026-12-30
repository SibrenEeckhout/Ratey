import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { ListQueryDto } from '../../common/dto/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? null : trim({ value });

export class CreateItemDto {
  @ApiProperty({ maxLength: 80 })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({ description: 'Object-storage key returned by /uploads/presign', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(255)
  imageKey?: string | null;
}

export class UpdateItemDto extends PartialType(CreateItemDto) {
  @ApiPropertyOptional({ description: 'Move the item to another own category' })
  @IsOptional()
  @IsUUID('4')
  categoryId?: string;
}

export const ITEM_SORTS = ['sortOrder', 'name', 'createdAt', 'rating', 'ratedAt'] as const;
export type ItemSort = (typeof ITEM_SORTS)[number];

export const ITEM_FILTERS = ['all', 'rated', 'unrated'] as const;
export type ItemFilter = (typeof ITEM_FILTERS)[number];

export class ItemListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ITEM_SORTS })
  @IsOptional()
  @IsIn(ITEM_SORTS)
  sort?: ItemSort;

  @ApiPropertyOptional({ enum: ITEM_FILTERS })
  @IsOptional()
  @IsIn(ITEM_FILTERS)
  filter?: ItemFilter;
}
