import { Global, Module } from '@nestjs/common';
import { MessagingService } from './messaging.service';
import { PubsubAdminService } from './pubsub-admin/pubsub-admin.service';
import { PubsubPublisherService } from './pubsub-publisher/pubsub-publisher.service';
import { PubsubSubscriberService } from './pubsub-subscriber/pubsub-subscriber.service';

@Global()
@Module({
  providers: [
    MessagingService,
    PubsubAdminService,
    PubsubPublisherService,
    PubsubSubscriberService,
  ],
  exports: [
    MessagingService,
    PubsubAdminService,
    PubsubPublisherService,
    PubsubSubscriberService,
  ],
})
export class MessagingModule {}
