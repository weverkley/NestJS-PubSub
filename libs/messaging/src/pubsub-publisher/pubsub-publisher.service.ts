import { Injectable } from '@nestjs/common';
import type { EventEnvelope } from '../contracts/event-envelope/event-envelope';
import { MessagingService } from '../messaging.service';

@Injectable()
export class PubsubPublisherService {
  constructor(private readonly messagingService: MessagingService) {}

  async publish<TPayload>(
    topicName: string,
    eventEnvelope: EventEnvelope<TPayload>,
  ): Promise<string> {
    return this.messagingService.pubsub.topic(topicName).publishMessage({
      data: Buffer.from(JSON.stringify(eventEnvelope)),
      attributes: {
        eventType: eventEnvelope.eventType,
        correlationId: eventEnvelope.correlationId,
        sourceService: eventEnvelope.sourceService,
      },
    });
  }
}
