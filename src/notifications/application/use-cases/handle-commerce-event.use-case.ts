import { Inject, Injectable } from '@nestjs/common';
import {
  EcommerceEvent,
  EcommerceEventType,
  isMarketingEvent,
} from '../../domain/ecommerce-event.type';
import { NotificationChannel } from '../../domain/notification-channel.type';
import { EVENT_DEDUPLICATION_STORE } from '../../domain/ports/event-deduplication-store.port';
import { NOTIFICATION_SENDERS } from '../../domain/ports/notification-sender.port';
import { USER_PREFERENCES_REPOSITORY } from '../../domain/ports/user-preferences-repository.port';

import type { Notification } from '../../domain/notification.entity';
import type { EventDeduplicationStore } from '../../domain/ports/event-deduplication-store.port';
import type { NotificationSender } from '../../domain/ports/notification-sender.port';
import type { UserPreferencesRepository } from '../../domain/ports/user-preferences-repository.port';
import type { UserPreferences } from '../../domain/user-preferences.entity';

type SentNotification = Notification & {
  status: 'sent';
};

type HandleCommerceEventResult = {
  status: 'accepted' | 'duplicate';
  eventId: string;
  message?: string;
  notificationsCreated: number;
  notifications: SentNotification[];
};

@Injectable()
export class HandleCommerceEventUseCase {
  constructor(
    @Inject(EVENT_DEDUPLICATION_STORE)
    private readonly deduplicationStore: EventDeduplicationStore,

    @Inject(USER_PREFERENCES_REPOSITORY)
    private readonly userPreferencesRepository: UserPreferencesRepository,

    @Inject(NOTIFICATION_SENDERS)
    private readonly senders: NotificationSender[],
  ) {}

  async execute(event: EcommerceEvent): Promise<HandleCommerceEventResult> {
    if (this.deduplicationStore.has(event.eventId)) {
      return {
        status: 'duplicate',
        eventId: event.eventId,
        message: 'Event already processed',
        notificationsCreated: 0,
        notifications: [],
      };
    }

    this.deduplicationStore.markAsProcessed(event.eventId);

    const preferences = this.userPreferencesRepository.findByUserId(
      event.userId,
    );

    if (isMarketingEvent(event.type) && !preferences.marketingConsent) {
      return {
        status: 'accepted',
        eventId: event.eventId,
        message: 'Marketing notification skipped because user did not opt in',
        notificationsCreated: 0,
        notifications: [],
      };
    }

    const channels = this.resolveChannels(preferences);

    const notifications = channels.map((channel) =>
      this.createNotification(event, channel),
    );

    for (const notification of notifications) {
      const sender = this.senders.find(
        (candidate) => candidate.channel === notification.channel,
      );

      if (!sender) {
        throw new Error(
          `No sender configured for channel ${notification.channel}`,
        );
      }

      await sender.send(notification);
    }

    return {
      status: 'accepted',
      eventId: event.eventId,
      notificationsCreated: notifications.length,
      notifications: notifications.map((notification) => ({
        ...notification,
        status: 'sent',
      })),
    };
  }

  private resolveChannels(preferences: UserPreferences): NotificationChannel[] {
    const channels: NotificationChannel[] = [];

    if (preferences.emailEnabled) {
      channels.push(NotificationChannel.EMAIL);
    }

    if (preferences.smsEnabled) {
      channels.push(NotificationChannel.SMS);
    }

    if (preferences.pushEnabled) {
      channels.push(NotificationChannel.PUSH);
    }

    return channels;
  }

  private createNotification(
    event: EcommerceEvent,
    channel: NotificationChannel,
  ): Notification {
    return {
      userId: event.userId,
      channel,
      eventType: event.type,
      message: this.buildMessage(event),
    };
  }

  private buildMessage(event: EcommerceEvent): string {
    const orderNumber = this.getPayloadString(event, 'orderNumber');

    switch (event.type) {
      case EcommerceEventType.ORDER_PLACED:
        return `Votre commande ${orderNumber} a bien été passée.`;

      case EcommerceEventType.ORDER_SHIPPED:
        return `Votre commande ${orderNumber} a été expédiée.`;

      case EcommerceEventType.ORDER_DELIVERED:
        return `Votre commande ${orderNumber} a été livrée.`;

      case EcommerceEventType.PRODUCT_PROMOTION:
        return 'Une promotion est disponible sur un produit que vous avez consulté.';

      default:
        return 'Nouvel événement e-commerce.';
    }
  }

  private getPayloadString(event: EcommerceEvent, key: string): string {
    const value = event.payload[key];

    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'number') {
      return String(value);
    }

    return '';
  }
}
