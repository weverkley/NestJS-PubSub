import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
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
import { CreateOrderDto } from './dto/create-order.dto/create-order.dto';
import {
  OrderTimelineEntryDto,
  type OrderStatus,
  OrderViewDto,
} from './dto/order-view.dto/order-view.dto';

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);
  private readonly orders = new Map<string, OrderViewDto>();

  constructor(
    private readonly messagingService: MessagingService,
    private readonly pubsubAdminService: PubsubAdminService,
    private readonly pubsubPublisherService: PubsubPublisherService,
    private readonly pubsubSubscriberService: PubsubSubscriberService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.pubsubAdminService.ensureDemoTopology();
    await this.pubsubSubscriberService.subscribe<BillingProcessedEvent>(
      this.messagingService.topology.billingProcessedSubscription,
      async (eventEnvelope) => this.handleBillingProcessed(eventEnvelope),
    );
  }

  async create(createOrderDto: CreateOrderDto): Promise<OrderViewDto> {
    const orderId = randomUUID();
    const correlationId = randomUUID();
    const createdAt = new Date().toISOString();

    const order = this.createProjection(
      orderId,
      correlationId,
      createOrderDto,
      createdAt,
    );

    this.orders.set(orderId, order);

    const eventEnvelope: EventEnvelope<OrderCreatedEvent> = {
      eventType: EVENT_TYPES.orderCreated,
      correlationId,
      sourceService: 'orders-service',
      publishedAt: createdAt,
      payload: {
        orderId,
        customerId: createOrderDto.customerId,
        sku: createOrderDto.sku,
        quantity: createOrderDto.quantity,
        totalAmount: createOrderDto.totalAmount,
        createdAt,
      },
    };

    await this.pubsubPublisherService.publish(
      this.messagingService.topology.orderCreatedTopic,
      eventEnvelope,
    );

    this.appendTimeline(
      orderId,
      'published.order-created',
      `Order event published to topic "${this.messagingService.topology.orderCreatedTopic}".`,
    );
    this.logger.log(`Published order.created for order ${orderId}`);

    return this.cloneOrder(orderId);
  }

  findAll(): OrderViewDto[] {
    return [...this.orders.values()].map((order) => structuredClone(order));
  }

  findOne(orderId: string): OrderViewDto {
    if (!this.orders.has(orderId)) {
      throw new NotFoundException(`Order ${orderId} was not found.`);
    }

    return this.cloneOrder(orderId);
  }

  private async handleBillingProcessed(
    eventEnvelope: EventEnvelope<BillingProcessedEvent>,
  ): Promise<void> {
    const order = this.orders.get(eventEnvelope.payload.orderId);

    if (!order) {
      this.logger.warn(
        `Received billing.processed for unknown order ${eventEnvelope.payload.orderId}`,
      );
      return;
    }

    const nextStatus: OrderStatus =
      eventEnvelope.payload.decision === 'APPROVED'
        ? 'BILLED'
        : 'BILLING_REJECTED';

    order.status = nextStatus;
    order.timeline.push({
      step: 'received.billing-processed',
      at: eventEnvelope.payload.processedAt,
      details: `${eventEnvelope.payload.decision} by billing-service. ${eventEnvelope.payload.reason}`,
    });

    this.logger.log(
      `Order ${order.orderId} updated to ${nextStatus} after billing response`,
    );
  }

  private createProjection(
    orderId: string,
    correlationId: string,
    createOrderDto: CreateOrderDto,
    createdAt: string,
  ): OrderViewDto {
    return {
      orderId,
      correlationId,
      customerId: createOrderDto.customerId,
      sku: createOrderDto.sku,
      quantity: createOrderDto.quantity,
      totalAmount: createOrderDto.totalAmount,
      status: 'PENDING_BILLING',
      timeline: [
        this.makeTimelineEntry(
          'received.http-request',
          createdAt,
          'Orders service accepted the command and created a pending order.',
        ),
      ],
    };
  }

  private appendTimeline(orderId: string, step: string, details: string): void {
    const order = this.orders.get(orderId);

    if (!order) {
      return;
    }

    order.timeline.push(
      this.makeTimelineEntry(step, new Date().toISOString(), details),
    );
  }

  private makeTimelineEntry(
    step: string,
    at: string,
    details: string,
  ): OrderTimelineEntryDto {
    return { step, at, details };
  }

  private cloneOrder(orderId: string): OrderViewDto {
    const order = this.orders.get(orderId);

    if (!order) {
      throw new NotFoundException(`Order ${orderId} was not found.`);
    }

    return structuredClone(order);
  }
}
