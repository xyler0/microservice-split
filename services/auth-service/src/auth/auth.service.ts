import { Injectable, UnauthorizedException, ConflictException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto, LoginDto, AuthResponseDto, ValidateTokenDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash },
    });

    const accessToken = this.issueToken(user.id, user.email);
    this.logger.log(`User registered: ${user.id}`);

    return { accessToken, userId: user.id, email: user.email };
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const accessToken = this.issueToken(user.id, user.email);
    this.logger.log(`User logged in: ${user.id}`);

    return { accessToken, userId: user.id, email: user.email };
  }

  async validateToken(token: string): Promise<ValidateTokenDto> {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.config.getOrThrow('JWT_SECRET'),
      });
      return { userId: payload.sub, email: payload.email, valid: true };
    } catch {
      return { userId: '', email: '', valid: false };
    }
  }

  private issueToken(userId: string, email: string): string {
    return this.jwtService.sign(
      { sub: userId, email },
      {
        secret: this.config.getOrThrow('JWT_SECRET'),
        expiresIn: this.config.get('JWT_EXPIRY', 3600),
      },
    );
  }
}
