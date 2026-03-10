import { Module } from '@nestjs/common';
import { MessagingModule } from '@app/messaging';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [MessagingModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
