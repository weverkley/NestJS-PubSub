import { Injectable, Logger } from '@nestjs/common';
import { MessagingService } from '../messaging.service';

@Injectable()
export class PubsubAdminService {
  private readonly logger = new Logger(PubsubAdminService.name);

  constructor(private readonly messagingService: MessagingService) {}

  async ensureDemoTopology(): Promise<void> {
    const topology = this.messagingService.topology;

    await this.ensureTopic(topology.orderCreatedTopic);
    await this.ensureTopic(topology.billingProcessedTopic);
    await this.ensureSubscription(
      topology.orderCreatedTopic,
      topology.orderCreatedSubscription,
    );
    await this.ensureSubscription(
      topology.billingProcessedTopic,
      topology.billingProcessedSubscription,
    );
  }

  private async ensureTopic(topicName: string): Promise<void> {
    const topic = this.messagingService.pubsub.topic(topicName);
    const [exists] = await topic.exists();

    if (exists) {
      return;
    }

    try {
      await this.messagingService.pubsub.createTopic(topicName);
      this.logger.log(`Created Pub/Sub topic "${topicName}"`);
    } catch (error) {
      if (!this.isAlreadyExistsError(error)) {
        throw error;
      }
    }
  }

  private async ensureSubscription(
    topicName: string,
    subscriptionName: string,
  ): Promise<void> {
    const subscription =
      this.messagingService.pubsub.subscription(subscriptionName);
    const [exists] = await subscription.exists();

    if (exists) {
      return;
    }

    try {
      await this.messagingService.pubsub
        .topic(topicName)
        .createSubscription(subscriptionName);
      this.logger.log(`Created Pub/Sub subscription "${subscriptionName}"`);
    } catch (error) {
      if (!this.isAlreadyExistsError(error)) {
        throw error;
      }
    }
  }

  private isAlreadyExistsError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 6
    );
  }
}
