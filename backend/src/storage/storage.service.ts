import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketCorsCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import type { Env } from '../config/env.js';

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export type UploadScope = 'categories' | 'items';

/**
 * Thin wrapper around an S3-compatible bucket.
 * Only object keys are persisted in the database; public URLs are derived
 * from STORAGE_PUBLIC_URL so the storage provider can change without a migration.
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: S3Client;
  /** Signs browser-facing URLs; points at the public endpoint when it differs from the internal one. */
  private readonly presignClient: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;
  readonly maxUploadBytes: number;

  constructor(private readonly config: ConfigService<Env, true>) {
    this.bucket = config.get('STORAGE_BUCKET');
    this.publicUrl = config.get('STORAGE_PUBLIC_URL').replace(/\/+$/, '');
    this.maxUploadBytes = config.get('MAX_UPLOAD_BYTES');
    const makeClient = (endpoint: string) =>
      new S3Client({
        endpoint,
        region: config.get('STORAGE_REGION'),
        forcePathStyle: config.get('STORAGE_FORCE_PATH_STYLE'),
        // Presigned URLs must not require checksum headers the browser won't send.
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
        credentials: {
          accessKeyId: config.get('STORAGE_ACCESS_KEY'),
          secretAccessKey: config.get('STORAGE_SECRET_KEY'),
        },
      });
    const internal = config.get('STORAGE_ENDPOINT');
    const presign = config.get('STORAGE_PRESIGN_ENDPOINT') ?? internal;
    this.client = makeClient(internal);
    this.presignClient = presign === internal ? this.client : makeClient(presign);
  }

  async onModuleInit() {
    if (this.config.get('NODE_ENV') === 'test') return;
    try {
      await this.ensureBucket();
    } catch (err) {
      this.logger.warn(
        `Object storage not reachable (${(err as Error).message}). Image uploads will fail until it is.`,
      );
    }
  }

  /**
   * Creates the bucket with a public-read policy if it does not exist yet (local dev convenience)
   * and makes sure browsers may PUT directly to it from the frontend origin.
   */
  private async ensureBucket() {
    let exists = true;
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      exists = false;
    }
    if (!exists) await this.createBucket();
    await this.applyCors();
  }

  private async applyCors() {
    try {
      await this.client.send(
        new PutBucketCorsCommand({
          Bucket: this.bucket,
          CORSConfiguration: {
            CORSRules: [
              {
                AllowedOrigins: [this.config.get('FRONTEND_URL')],
                AllowedMethods: ['PUT', 'GET', 'HEAD'],
                AllowedHeaders: ['*'],
                ExposeHeaders: ['ETag'],
                MaxAgeSeconds: 3600,
              },
            ],
          },
        }),
      );
    } catch (err) {
      this.logger.warn(`Could not set bucket CORS (${(err as Error).message}); configure it manually.`);
    }
  }

  private async createBucket() {
    await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
    await this.client.send(
      new PutBucketPolicyCommand({
        Bucket: this.bucket,
        Policy: JSON.stringify({
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${this.bucket}/*`],
            },
          ],
        }),
      }),
    );
    this.logger.log(`Created bucket "${this.bucket}" with public-read policy`);
  }

  isAllowedContentType(contentType: string): boolean {
    return contentType in ALLOWED_IMAGE_TYPES;
  }

  buildKey(userId: string, scope: UploadScope, contentType: string): string {
    const ext = ALLOWED_IMAGE_TYPES[contentType] ?? 'bin';
    return `users/${userId}/${scope}/${randomUUID()}.${ext}`;
  }

  /** Returns a short-lived URL the browser can PUT the file to directly. */
  async presignUpload(key: string, contentType: string, contentLength: number) {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
      // Keys are unique per upload, so objects can be cached forever.
      CacheControl: 'public, max-age=31536000, immutable',
    });
    const url = await getSignedUrl(this.presignClient, command, { expiresIn: 300 });
    return { url, key, expiresIn: 300 };
  }

  async objectExists(key: string): Promise<boolean> {
    try {
      await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return true;
    } catch {
      return false;
    }
  }

  /** Keys are namespaced per user; use this to make sure a user only references their own uploads. */
  keyBelongsToUser(key: string, userId: string): boolean {
    return key.startsWith(`users/${userId}/`);
  }

  async deleteObject(key: string | null | undefined) {
    if (!key) return;
    try {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } catch (err) {
      this.logger.warn(`Failed to delete object ${key}: ${(err as Error).message}`);
    }
  }

  async deleteObjects(keys: Array<string | null | undefined>) {
    const valid = keys.filter((k): k is string => !!k);
    if (valid.length === 0) return;
    // S3 allows max 1000 keys per request
    for (let i = 0; i < valid.length; i += 1000) {
      const chunk = valid.slice(i, i + 1000);
      try {
        await this.client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: chunk.map((Key) => ({ Key })), Quiet: true },
          }),
        );
      } catch (err) {
        this.logger.warn(`Failed to bulk delete ${chunk.length} objects: ${(err as Error).message}`);
      }
    }
  }

  toPublicUrl(key: string | null | undefined): string | null {
    return key ? `${this.publicUrl}/${key}` : null;
  }
}
