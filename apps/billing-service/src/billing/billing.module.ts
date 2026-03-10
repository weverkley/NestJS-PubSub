import { Module } from '@nestjs/common';
import { MessagingModule } from '@app/messaging';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';

@Module({
  imports: [MessagingModule],
  controllers: [BillingController],
  providers: [BillingService],
})
export class BillingModule {}
