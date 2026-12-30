import { Body, Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { CurrentUser, Public } from '../common/decorators/index.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import { AuthService } from './auth.service.js';
import { LoginDto, RegisterDto } from './dto/index.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  @ApiCreatedResponse({ description: 'Account created; JWT set as HttpOnly cookie' })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.register(dto);
    res.cookie(this.auth.cookieName(), result.accessToken, this.auth.cookieOptions());
    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ description: 'Logged in; JWT set as HttpOnly cookie' })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(dto);
    res.cookie(this.auth.cookieName(), result.accessToken, this.auth.cookieOptions());
    return { user: result.user };
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    const { maxAge: _m, ...opts } = this.auth.cookieOptions();
    res.clearCookie(this.auth.cookieName(), opts);
  }

  @Get('me')
  @ApiCookieAuth()
  @ApiOkResponse({ description: 'Currently authenticated user' })
  me(@CurrentUser() user: AuthUser) {
    return { user };
  }
}
