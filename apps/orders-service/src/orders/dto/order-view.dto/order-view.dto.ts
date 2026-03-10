export type OrderStatus = 'PENDING_BILLING' | 'BILLED' | 'BILLING_REJECTED';

export class OrderTimelineEntryDto {
  step!: string;
  at!: string;
  details!: string;
}

export class OrderViewDto {
  orderId!: string;
  correlationId!: string;
  customerId!: string;
  sku!: string;
  quantity!: number;
  totalAmount!: number;
  status!: OrderStatus;
  timeline!: OrderTimelineEntryDto[];
}
