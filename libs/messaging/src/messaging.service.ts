import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PubSub } from '@google-cloud/pubsub';
import {
  DEFAULT_MESSAGING_TOPOLOGY,
  type MessagingTopology,
} from './contracts/event-envelope/event-envelope';

@Injectable()
export class MessagingService {
  readonly pubsub: PubSub;

  constructor(private readonly configService: ConfigService) {
    this.pubsub = new PubSub({
      projectId: this.projectId,
    });
  }

  get projectId(): string {
    return this.configService.get<string>('GCP_PROJECT_ID') ?? 'pubsub-demo';
  }

  get topology(): MessagingTopology {
    return {
      orderCreatedTopic:
        this.configService.get<string>('ORDER_CREATED_TOPIC') ??
        DEFAULT_MESSAGING_TOPOLOGY.orderCreatedTopic,
      orderCreatedSubscription:
        this.configService.get<string>('ORDER_CREATED_SUBSCRIPTION') ??
        DEFAULT_MESSAGING_TOPOLOGY.orderCreatedSubscription,
      billingProcessedTopic:
        this.configService.get<string>('BILLING_PROCESSED_TOPIC') ??
        DEFAULT_MESSAGING_TOPOLOGY.billingProcessedTopic,
      billingProcessedSubscription:
        this.configService.get<string>('BILLING_PROCESSED_SUBSCRIPTION') ??
        DEFAULT_MESSAGING_TOPOLOGY.billingProcessedSubscription,
    };
  }
}
