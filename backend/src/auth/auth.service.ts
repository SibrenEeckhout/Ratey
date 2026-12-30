import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.module.js';
import type { JwtPayload } from './jwt-auth.guard.js';
import { LoginDto, RegisterDto } from './dto/index.js';

export interface AuthResult {
  user: AuthUser;
  accessToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: dto.email, mode: 'insensitive' } },
          { username: { equals: dto.username, mode: 'insensitive' } },
        ],
      },
      select: { email: true, username: true },
    });
    if (existing) {
      const field = existing.email.toLowerCase() === dto.email ? 'email' : 'username';
      throw new ConflictException(`This ${field} is already taken`);
    }

    const passwordHash = await this.hashPassword(dto.password);
    const user = await this.prisma.user.create({
      data: { email: dto.email, username: dto.username, passwordHash },
      select: { id: true, email: true, username: true },
    });
    return { user, accessToken: await this.sign(user) };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: dto.identifier, mode: 'insensitive' } },
          { username: { equals: dto.identifier, mode: 'insensitive' } },
        ],
      },
      select: { id: true, email: true, username: true, passwordHash: true },
    });

    // Always run a hash verification to keep timing consistent for unknown users.
    const valid = user
      ? await argon2.verify(user.passwordHash, dto.password)
      : (await argon2.verify(await this.dummyHash(), dto.password), false);

    if (!user || !valid) throw new UnauthorizedException('Invalid credentials');

    const { passwordHash: _ignored, ...safe } = user;
    return { user: safe, accessToken: await this.sign(safe) };
  }

  hashPassword(password: string) {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  verifyPassword(hash: string, password: string) {
    return argon2.verify(hash, password);
  }

  cookieOptions() {
    const isProd = this.config.get('NODE_ENV') === 'production';
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: this.expiresInMs(),
    };
  }

  cookieName() {
    return this.config.get('COOKIE_NAME');
  }

  private sign(user: AuthUser) {
    const payload: JwtPayload = { sub: user.id, email: user.email, username: user.username };
    return this.jwt.signAsync(payload);
  }

  private expiresInMs(): number {
    const raw = this.config.get('JWT_EXPIRES_IN');
    const match = /^(\d+)([smhd])?$/.exec(raw);
    if (!match) return 60 * 60 * 1000;
    const n = Number(match[1]);
    const unit = match[2] ?? 's';
    const mult = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit] ?? 1000;
    return n * mult;
  }

  private dummyHashPromise?: Promise<string>;
  private dummyHash() {
    this.dummyHashPromise ??= this.hashPassword('dummy-password-for-timing');
    return this.dummyHashPromise;
  }
}
