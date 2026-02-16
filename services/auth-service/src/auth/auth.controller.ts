import { Controller, Post, Body, Headers, ValidationPipe, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto, AuthResponseDto, ValidateTokenDto } from './dto/auth.dto';

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register new user' })
  @ApiResponse({ status: 201, type: AuthResponseDto })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  async register(@Body(ValidationPipe) dto: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(dto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login and receive access token' })
  @ApiResponse({ status: 201, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body(ValidationPipe) dto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(dto);
  }

  @Get('validate')
  @ApiOperation({ summary: 'Validate token (internal endpoint)' })
  @ApiBearerAuth()
  @ApiResponse({ status: 200, type: ValidateTokenDto })
  async validate(@Headers('authorization') auth: string): Promise<ValidateTokenDto> {
    const token = auth?.replace('Bearer ', '') ?? '';
    return this.authService.validateToken(token);
  }
}
