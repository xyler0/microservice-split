import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto, OrderResponseDto } from './dto/order.dto';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(private prisma: PrismaService) {}

  async createOrder(userId: string, dto: CreateOrderDto): Promise<OrderResponseDto> {
    // Ensure user profile exists in core DB
    await this.prisma.userProfile.upsert({
      where: { authUserId: userId },
      update: {},
      create: { authUserId: userId, displayName: userId },
    });

    const order = await this.prisma.order.create({
      data: { userId, amount: dto.amount, currency: dto.currency },
    });

    this.logger.log(`Order created: ${order.id} for user ${userId}`);
    return this.mapToDto(order);
  }

  async getUserOrders(userId: string): Promise<OrderResponseDto[]> {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(o => this.mapToDto(o));
  }

  async getOrder(id: string, userId: string): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order || order.userId !== userId) throw new NotFoundException('Order not found');
    return this.mapToDto(order);
  }

  private mapToDto(order: any): OrderResponseDto {
    return {
      id: order.id,
      userId: order.userId,
      amount: Number(order.amount),
      currency: order.currency,
      status: order.status,
      createdAt: order.createdAt,
    };
  }
}
