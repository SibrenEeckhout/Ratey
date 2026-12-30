import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty({ minimum: 0, maximum: 100, description: 'Integer score from 0 to 100' })
  @IsInt()
  @Min(0)
  @Max(100)
  rating!: number;

  @ApiPropertyOptional({ maxLength: 2000, nullable: true })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value))
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(2000)
  comment?: string | null;
}

export class UpdateReviewDto extends PartialType(CreateReviewDto) {}
