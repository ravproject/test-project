import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import { Role } from './roles.decorator';

@Injectable()
export class AuthService {
  private readonly demoUsers: { username: string; salt: string; passwordHash: Buffer; role: Role }[];

  constructor() {
    this.demoUsers = [
      this.createUser('admin', process.env.ADMIN_PASSWORD || 'admin123', 'ADMIN'),
      this.createUser('staff', process.env.STAFF_PASSWORD || 'staff123', 'STAFF'),
    ];
  }

  private createUser(username: string, plainPassword: string, role: Role) {
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(plainPassword, salt, 64);
    return { username, salt, passwordHash, role };
  }

  login(username: string, password: string) {
    const user = this.demoUsers.find((u) => u.username === username);
    if (!user) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const candidateHash = crypto.scryptSync(password, user.salt, 64);
    if (!crypto.timingSafeEqual(candidateHash, user.passwordHash)) {
      throw new UnauthorizedException('Username atau password salah');
    }

    const secret = process.env.JWT_SECRET || 'dev-secret-change-in-prod';
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: user.username,
        role: user.role,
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
