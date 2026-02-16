import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ValidatedUser {
  userId: string;
  email: string;
}

@Injectable()
export class AuthClient {
  private readonly logger = new Logger(AuthClient.name);
  private readonly authServiceUrl: string;

  constructor(private config: ConfigService) {
    this.authServiceUrl = this.config.getOrThrow('AUTH_SERVICE_URL');
  }

  /**
   * Validate token via HTTP call to Auth Service
   * Core service never decodes the token itself
   */
  async validateToken(token: string): Promise<ValidatedUser> {
    try {
      const response = await fetch(`${this.authServiceUrl}/validate`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(5000), // 5s timeout
      });

      if (!response.ok) {
        throw new UnauthorizedException('Token validation failed');
      }

      const data = await response.json() as { valid: boolean; userId: string; email: string };

      if (!data.valid) {
        throw new UnauthorizedException('Invalid token');
      }

      return { userId: data.userId, email: data.email };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;

      // Auth service is down - degrade gracefully
      this.logger.error(`Auth service unavailable: ${(error as Error).message}`);
      throw new ServiceUnavailableException('Auth service unavailable');
    }
  }
}
