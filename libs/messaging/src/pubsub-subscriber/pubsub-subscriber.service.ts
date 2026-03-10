import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import type { Message, Subscription } from '@google-cloud/pubsub';
import type { EventEnvelope } from '../contracts/event-envelope/event-envelope';
import { MessagingService } from '../messaging.service';

type EventHandler<TPayload> = (
  eventEnvelope: EventEnvelope<TPayload>,
) => Promise<void>;

@Injectable()
export class PubsubSubscriberService implements OnApplicationShutdown {
  private readonly logger = new Logger(PubsubSubscriberService.name);
  private readonly subscriptions = new Map<string, Subscription>();

  constructor(private readonly messagingService: MessagingService) {}

  async subscribe<TPayload>(
    subscriptionName: string,
    eventHandler: EventHandler<TPayload>,
  ): Promise<void> {
    if (this.subscriptions.has(subscriptionName)) {
      return;
    }

    const subscription =
      this.messagingService.pubsub.subscription(subscriptionName);

    subscription.on('message', (message: Message) => {
      void this.handleMessage(message, eventHandler);
    });
    subscription.on('error', (error: Error) => {
      this.logger.error(
        `Subscription "${subscriptionName}" failed: ${error.message}`,
      );
    });

    this.subscriptions.set(subscriptionName, subscription);
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.all(
      [...this.subscriptions.values()].map(async (subscription) => {
        await subscription.close();
      }),
    );
  }

  private async handleMessage<TPayload>(
    message: Message,
    eventHandler: EventHandler<TPayload>,
  ): Promise<void> {
    try {
      const eventEnvelope = JSON.parse(
        message.data.toString(),
      ) as EventEnvelope<TPayload>;
      await eventHandler(eventEnvelope);
      message.ack();
    } catch (error) {
      this.logger.error(
        `Failed to process Pub/Sub message ${message.id}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
      message.nack();
    }
  }
}
