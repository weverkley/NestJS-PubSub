import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  BillingProcessedEvent,
  EVENT_TYPES,
  type EventEnvelope,
  MessagingService,
  type OrderCreatedEvent,
  PubsubAdminService,
  PubsubPublisherService,
  PubsubSubscriberService,
} from '@app/messaging';
import { randomUUID } from 'node:crypto';

type BillingJobView = {
  jobId: string;
  correlationId: string;
  orderId: string;
  decision: BillingProcessedEvent['decision'];
  reason: string;
  invoiceId: string;
  totalAmount: number;
  receivedAt: string;
  processedAt: string;
};

@Injectable()
export class BillingService implements OnModuleInit {
  private readonly logger = new Logger(BillingService.name);
  private readonly processedJobs: BillingJobView[] = [];

  constructor(
    private readonly messagingService: MessagingService,
    private readonly pubsubAdminService: PubsubAdminService,
    private readonly pubsubPublisherService: PubsubPublisherService,
    private readonly pubsubSubscriberService: PubsubSubscriberService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.pubsubAdminService.ensureDemoTopology();
    await this.pubsubSubscriberService.subscribe<OrderCreatedEvent>(
      this.messagingService.topology.orderCreatedSubscription,
      async (eventEnvelope) => this.processOrder(eventEnvelope),
    );
  }

  findAll(): BillingJobView[] {
    return this.processedJobs.map((job) => structuredClone(job));
  }

  private async processOrder(
    eventEnvelope: EventEnvelope<OrderCreatedEvent>,
  ): Promise<void> {
    const receivedAt = new Date().toISOString();
    const processingDelayMs = this.getProcessingDelayMs();

    await this.delay(processingDelayMs);

    const decision =
      eventEnvelope.payload.totalAmount <= this.getAutoApprovalThreshold()
        ? 'APPROVED'
        : 'REJECTED';

    const reason =
      decision === 'APPROVED'
        ? 'Amount is within the billing auto-approval threshold.'
        : 'Amount exceeds the billing auto-approval threshold.';
    const processedAt = new Date().toISOString();

    const billingEvent: EventEnvelope<BillingProcessedEvent> = {
      eventType: EVENT_TYPES.billingProcessed,
      correlationId: eventEnvelope.correlationId,
      sourceService: 'billing-service',
      publishedAt: processedAt,
      payload: {
        orderId: eventEnvelope.payload.orderId,
        invoiceId: `inv-${randomUUID().slice(0, 8)}`,
        decision,
        reason,
        processedAt,
      },
    };

    await this.pubsubPublisherService.publish(
      this.messagingService.topology.billingProcessedTopic,
      billingEvent,
    );

    this.processedJobs.unshift({
      jobId: randomUUID(),
      correlationId: eventEnvelope.correlationId,
      orderId: eventEnvelope.payload.orderId,
      decision,
      reason,
      invoiceId: billingEvent.payload.invoiceId,
      totalAmount: eventEnvelope.payload.totalAmount,
      receivedAt,
      processedAt,
    });

    this.logger.log(
      `Processed order ${eventEnvelope.payload.orderId} with decision ${decision}`,
    );
  }

  private getProcessingDelayMs(): number {
    return Number(process.env.BILLING_PROCESSING_DELAY_MS ?? 1200);
  }

  private getAutoApprovalThreshold(): number {
    return Number(process.env.BILLING_AUTO_APPROVAL_THRESHOLD ?? 1000);
  }

  private async delay(durationMs: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, durationMs));
  }
}
