import { EcommerceEventType } from '../../domain/ecommerce-event.type';
import { NotificationChannel } from '../../domain/notification-channel.type';
import { HandleCommerceEventUseCase } from './handle-commerce-event.use-case';

import type { EventDeduplicationStore } from '../../domain/ports/event-deduplication-store.port';
import type { NotificationSender } from '../../domain/ports/notification-sender.port';
import type { UserPreferencesRepository } from '../../domain/ports/user-preferences-repository.port';
import type { UserPreferences } from '../../domain/user-preferences.entity';

describe('HandleCommerceEventUseCase', () => {
  let deduplicationStore: EventDeduplicationStore;
  let preferencesRepository: UserPreferencesRepository;

  let emailSender: NotificationSender;
  let smsSender: NotificationSender;
  let pushSender: NotificationSender;

  let useCase: HandleCommerceEventUseCase;

  const processedEventIds = new Set<string>();

  const preferences: Record<string, UserPreferences> = {
    user_123: {
      userId: 'user_123',
      emailEnabled: true,
      smsEnabled: false,
      pushEnabled: true,
      marketingConsent: true,
    },
    user_456: {
      userId: 'user_456',
      emailEnabled: true,
      smsEnabled: true,
      pushEnabled: false,
      marketingConsent: false,
    },
  };

  beforeEach(() => {
    processedEventIds.clear();

    deduplicationStore = {
      has: jest.fn((eventId: string) => processedEventIds.has(eventId)),
      markAsProcessed: jest.fn((eventId: string) => {
        processedEventIds.add(eventId);
      }),
    };

    preferencesRepository = {
      findByUserId: jest.fn((userId: string) => preferences[userId]),
    };

    emailSender = {
      channel: NotificationChannel.EMAIL,
      send: jest.fn().mockResolvedValue(undefined),
    };

    smsSender = {
      channel: NotificationChannel.SMS,
      send: jest.fn().mockResolvedValue(undefined),
    };

    pushSender = {
      channel: NotificationChannel.PUSH,
      send: jest.fn().mockResolvedValue(undefined),
    };

    useCase = new HandleCommerceEventUseCase(
      deduplicationStore,
      preferencesRepository,
      [emailSender, smsSender, pushSender],
    );
  });

  it('should create email and push notifications for a transactional event according to user preferences', async () => {
    const result = await useCase.execute({
      eventId: 'event_001',
      type: EcommerceEventType.ORDER_PLACED,
      userId: 'user_123',
      payload: {
        orderNumber: 'CMD-001',
      },
    });

    expect(result.status).toBe('accepted');
    expect(result.eventId).toBe('event_001');
    expect(result.notificationsCreated).toBe(2);

    expect(result.notifications).toEqual([
      expect.objectContaining({
        userId: 'user_123',
        channel: NotificationChannel.EMAIL,
        eventType: EcommerceEventType.ORDER_PLACED,
        status: 'sent',
      }),
      expect.objectContaining({
        userId: 'user_123',
        channel: NotificationChannel.PUSH,
        eventType: EcommerceEventType.ORDER_PLACED,
        status: 'sent',
      }),
    ]);

    expect(emailSender.send).toHaveBeenCalledTimes(1);
    expect(pushSender.send).toHaveBeenCalledTimes(1);
    expect(smsSender.send).not.toHaveBeenCalled();
  });

  it('should not process the same event twice', async () => {
    const event = {
      eventId: 'event_duplicate',
      type: EcommerceEventType.ORDER_PLACED,
      userId: 'user_123',
      payload: {
        orderNumber: 'CMD-002',
      },
    };

    await useCase.execute(event);
    const result = await useCase.execute(event);

    expect(result).toEqual({
      status: 'duplicate',
      eventId: 'event_duplicate',
      message: 'Event already processed',
      notificationsCreated: 0,
      notifications: [],
    });

    expect(emailSender.send).toHaveBeenCalledTimes(1);
    expect(pushSender.send).toHaveBeenCalledTimes(1);
    expect(smsSender.send).not.toHaveBeenCalled();
  });

  it('should skip promotional notifications when user has no marketing consent', async () => {
    const result = await useCase.execute({
      eventId: 'event_promo_001',
      type: EcommerceEventType.PRODUCT_PROMOTION,
      userId: 'user_456',
      payload: {
        productId: 'product_123',
        discountPercent: 20,
      },
    });

    expect(result).toEqual({
      status: 'accepted',
      eventId: 'event_promo_001',
      message: 'Marketing notification skipped because user did not opt in',
      notificationsCreated: 0,
      notifications: [],
    });

    expect(emailSender.send).not.toHaveBeenCalled();
    expect(smsSender.send).not.toHaveBeenCalled();
    expect(pushSender.send).not.toHaveBeenCalled();
  });

  it('should create email and sms notifications when user has both channels enabled', async () => {
    const result = await useCase.execute({
      eventId: 'event_delivered_001',
      type: EcommerceEventType.ORDER_DELIVERED,
      userId: 'user_456',
      payload: {
        orderNumber: 'CMD-003',
      },
    });

    expect(result.status).toBe('accepted');
    expect(result.eventId).toBe('event_delivered_001');
    expect(result.notificationsCreated).toBe(2);

    expect(result.notifications).toEqual([
      expect.objectContaining({
        userId: 'user_456',
        channel: NotificationChannel.EMAIL,
        eventType: EcommerceEventType.ORDER_DELIVERED,
        status: 'sent',
      }),
      expect.objectContaining({
        userId: 'user_456',
        channel: NotificationChannel.SMS,
        eventType: EcommerceEventType.ORDER_DELIVERED,
        status: 'sent',
      }),
    ]);

    expect(emailSender.send).toHaveBeenCalledTimes(1);
    expect(smsSender.send).toHaveBeenCalledTimes(1);
    expect(pushSender.send).not.toHaveBeenCalled();
  });
});
