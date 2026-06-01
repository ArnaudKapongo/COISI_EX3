import { Injectable } from '@nestjs/common';
import { NotificationChannel } from '../domain/notification-channel.type';
import { Notification } from '../domain/notification.entity';
import { NotificationSender } from '../domain/ports/notification-sender.port';

@Injectable()
export class MockSmsSender implements NotificationSender {
    channel = NotificationChannel.SMS;

    async send(notification: Notification): Promise<void> {
        console.log(`[SMS] ${notification.message}`);
    }
}