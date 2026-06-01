import { Module } from '@nestjs/common';
import { HandleCommerceEventUseCase } from './application/use-cases/handle-commerce-event.use-case';
import { EVENT_DEDUPLICATION_STORE } from './domain/ports/event-deduplication-store.port';
import { NOTIFICATION_SENDERS } from './domain/ports/notification-sender.port';
import { USER_PREFERENCES_REPOSITORY } from './domain/ports/user-preferences-repository.port';
import { InMemoryEventDeduplicationStore } from './infrastructure/in-memory-event-deduplication.store';
import { InMemoryUserPreferencesRepository } from './infrastructure/in-memory-user-preferences.repository';
import { MockEmailSender } from './infrastructure/mock-email.sender';
import { MockPushSender } from './infrastructure/mock-push.sender';
import { MockSmsSender } from './infrastructure/mock-sms.sender';
import { NotificationsController } from './presentation/notifications.controller';

@Module({
  controllers: [NotificationsController],
  providers: [
    HandleCommerceEventUseCase,
    MockEmailSender,
    MockSmsSender,
    MockPushSender,
    {
      provide: EVENT_DEDUPLICATION_STORE,
      useClass: InMemoryEventDeduplicationStore,
    },
    {
      provide: USER_PREFERENCES_REPOSITORY,
      useClass: InMemoryUserPreferencesRepository,
    },
    {
      provide: NOTIFICATION_SENDERS,
      useFactory: (
        emailSender: MockEmailSender,
        smsSender: MockSmsSender,
        pushSender: MockPushSender,
      ) => [emailSender, smsSender, pushSender],
      inject: [MockEmailSender, MockSmsSender, MockPushSender],
    },
  ],
})
export class NotificationsModule { }