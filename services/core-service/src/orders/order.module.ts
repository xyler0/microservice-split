import { Module } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { AuthClient } from '../auth/auth.client';
import { AuthGuard } from '../common/guards/auth.guard';

@Module({
  controllers: [OrderController],
  providers: [OrderService, AuthClient, AuthGuard],
})
export class OrderModule {}
