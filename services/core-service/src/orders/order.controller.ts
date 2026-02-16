import { Controller, Post, Get, Body, Param, Request, UseGuards, ValidationPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto, OrderResponseDto } from './dto/order.dto';
import { AuthGuard } from '../common/guards/auth.guard';

@ApiTags('orders')
@Controller('orders')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class OrderController {
  constructor(private orderService: OrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create order for authenticated user' })
  @ApiResponse({ status: 201, type: OrderResponseDto })
  async create(
    @Request() req: any,
    @Body(ValidationPipe) dto: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    return this.orderService.createOrder(req.user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List orders for authenticated user' })
  @ApiResponse({ status: 200, type: [OrderResponseDto] })
  async list(@Request() req: any): Promise<OrderResponseDto[]> {
    return this.orderService.getUserOrders(req.user.userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single order' })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async getOne(@Param('id') id: string, @Request() req: any): Promise<OrderResponseDto> {
    return this.orderService.getOrder(id, req.user.userId);
  }
}
