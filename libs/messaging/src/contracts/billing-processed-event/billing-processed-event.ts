export interface BillingProcessedEvent {
  orderId: string;
  invoiceId: string;
  decision: 'APPROVED' | 'REJECTED';
  reason: string;
  processedAt: string;
}
