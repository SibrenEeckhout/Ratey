import { Body, Controller, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsIn, IsInt, IsString, Max, Min } from 'class-validator';
import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/index.js';
import { StorageService, type UploadScope } from '../storage/storage.service.js';

export class PresignUploadDto {
  @ApiProperty({ enum: ['categories', 'items'] })
  @IsIn(['categories', 'items'])
  scope!: UploadScope;

  @ApiProperty({ example: 'image/webp' })
  @IsString()
  contentType!: string;

  @ApiProperty({ description: 'File size in bytes' })
  @IsInt()
  @Min(1)
  @Max(50 * 1024 * 1024)
  size!: number;
}

@ApiTags('uploads')
@ApiCookieAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly storage: StorageService) {}

  @Post('presign')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiCreatedResponse({ description: 'Presigned PUT URL for a direct-to-storage upload' })
  async presign(@CurrentUser('id') userId: string, @Body() dto: PresignUploadDto) {
    if (!this.storage.isAllowedContentType(dto.contentType)) {
      throw new BadRequestException('Only JPEG, PNG, WebP and GIF images are allowed');
    }
    if (dto.size > this.storage.maxUploadBytes) {
      throw new PayloadTooLargeException(
        `Image must be smaller than ${Math.round(this.storage.maxUploadBytes / 1024 / 1024)} MB`,
      );
    }
    const key = this.storage.buildKey(userId, dto.scope, dto.contentType);
    const presigned = await this.storage.presignUpload(key, dto.contentType, dto.size);
    return { ...presigned, publicUrl: this.storage.toPublicUrl(key) };
  }
}
