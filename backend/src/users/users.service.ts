import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.module.js';
import { StorageService } from '../storage/storage.service.js';
import { ChangePasswordDto, DeleteAccountDto, UpdateProfileDto } from './dto/index.js';

const profileSelect = {
  id: true,
  email: true,
  username: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly storage: StorageService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
    if (!user) throw new NotFoundException('User not found');

    const [categories, items, reviews] = await this.prisma.$transaction([
      this.prisma.category.count({ where: { userId } }),
      this.prisma.item.count({ where: { category: { userId } } }),
      this.prisma.review.count({ where: { userId } }),
    ]);

    return { ...user, counts: { categories, items, reviews } };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.email === undefined && dto.username === undefined) {
      throw new BadRequestException('Nothing to update');
    }

    const clash = await this.prisma.user.findFirst({
      where: {
        id: { not: userId },
        OR: [
          ...(dto.email ? [{ email: { equals: dto.email, mode: 'insensitive' as const } }] : []),
          ...(dto.username
            ? [{ username: { equals: dto.username, mode: 'insensitive' as const } }]
            : []),
        ],
      },
      select: { email: true, username: true },
    });
    if (clash) {
      const field = dto.email && clash.email.toLowerCase() === dto.email ? 'email' : 'username';
      throw new ConflictException(`This ${field} is already taken`);
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { email: dto.email, username: dto.username },
      select: profileSelect,
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (!(await this.auth.verifyPassword(user.passwordHash, dto.currentPassword))) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the current one');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await this.auth.hashPassword(dto.newPassword) },
    });
  }

  async deleteAccount(userId: string, dto: DeleteAccountDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user) throw new NotFoundException('User not found');
    if (!(await this.auth.verifyPassword(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Password is incorrect');
    }

    const [categories, items] = await this.prisma.$transaction([
      this.prisma.category.findMany({ where: { userId }, select: { imageKey: true } }),
      this.prisma.item.findMany({ where: { category: { userId } }, select: { imageKey: true } }),
    ]);

    // Cascade rules remove categories, items and reviews.
    await this.prisma.user.delete({ where: { id: userId } });
    await this.storage.deleteObjects([...categories, ...items].map((r) => r.imageKey));
  }
}
