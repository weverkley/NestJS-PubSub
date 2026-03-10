import { NestFactory } from '@nestjs/core';
import { BillingServiceModule } from './billing-service.module';

async function bootstrap() {
  const app = await NestFactory.create(BillingServiceModule);
  await app.listen(
    process.env.BILLING_SERVICE_PORT ?? process.env.PORT ?? 3001,
  );
}
bootstrap();
