export interface OrderCreatedEvent {
  orderId: string;
  customerId: string;
  sku: string;
  quantity: number;
  totalAmount: number;
  createdAt: string;
}
