import { NotificationChannel } from '../notification-channel.type';
import { Notification } from '../notification.entity';

export const NOTIFICATION_SENDERS = Symbol('NOTIFICATION_SENDERS');

export interface NotificationSender {
    channel: NotificationChannel;
    send(notification: Notification): Promise<void>;
}