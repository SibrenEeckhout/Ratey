import { ApiPropertyOptional } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { ListQueryDto } from '../../common/dto/index.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? null : trim({ value });

export class CreateCategoryDto {
  @ApiProperty({ maxLength: 60 })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name!: string;

  @ApiPropertyOptional({ maxLength: 300, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @ApiPropertyOptional({ description: 'Icon identifier (e.g. lucide icon name)', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(40)
  icon?: string | null;

  @ApiPropertyOptional({ example: '#4f46e5', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @ValidateIf((_, v) => v !== null)
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color must be a hex color like #4f46e5' })
  color?: string | null;

  @ApiPropertyOptional({ description: 'Object-storage key returned by /uploads/presign', nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(255)
  imageKey?: string | null;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}

export const CATEGORY_SORTS = ['sortOrder', 'name', 'createdAt', 'averageRating', 'itemCount'] as const;
export type CategorySort = (typeof CATEGORY_SORTS)[number];

export class CategoryListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: CATEGORY_SORTS })
  @IsOptional()
  @IsIn(CATEGORY_SORTS)
  sort?: CategorySort;
}
