export type EventType = 'order.created' | 'billing.processed';

export interface EventEnvelope<TPayload> {
  eventType: EventType;
  correlationId: string;
  sourceService: string;
  publishedAt: string;
  payload: TPayload;
}

export type MessagingTopology = {
  orderCreatedTopic: string;
  orderCreatedSubscription: string;
  billingProcessedTopic: string;
  billingProcessedSubscription: string;
};

export const EVENT_TYPES = {
  orderCreated: 'order.created',
  billingProcessed: 'billing.processed',
} as const;

export const DEFAULT_MESSAGING_TOPOLOGY: MessagingTopology = {
  orderCreatedTopic: 'orders.created',
  orderCreatedSubscription: 'billing-service.orders-created',
  billingProcessedTopic: 'billing.processed',
  billingProcessedSubscription: 'orders-service.billing-processed',
};
