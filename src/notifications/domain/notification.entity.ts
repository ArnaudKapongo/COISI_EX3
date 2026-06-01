import { EcommerceEventType } from './ecommerce-event.type';
import { NotificationChannel } from './notification-channel.type';

export type Notification = {
    userId: string;
    channel: NotificationChannel;
    eventType: EcommerceEventType;
    message: string;
};