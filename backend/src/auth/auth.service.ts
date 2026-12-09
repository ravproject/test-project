import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from './roles.decorator';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const [salt, storedHashHex] = user.passwordHash.split(':');
    if (!salt || !storedHashHex) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const candidateHash = crypto.scryptSync(password, salt, 64);
    const storedHash = Buffer.from(storedHashHex, 'hex');
    if (candidateHash.length !== storedHash.length || !crypto.timingSafeEqual(candidateHash, storedHash)) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const secret = process.env.JWT_SECRET || 'dev-secret-change-in-prod';
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: user.username,
        role: user.role as Role,
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8, // 8 hours
      }),
    ).toString('base64url');

    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${header}.${payload}`)
      .digest('base64url');

    return {
      accessToken: `${header}.${payload}.${signature}`,
      user: { username: user.username, role: user.role },
    };
  }
}
