import { Injectable } from '@nestjs/common';
import { UserPreferencesRepository } from '../domain/ports/user-preferences-repository.port';
import { UserPreferences } from '../domain/user-preferences.entity';

@Injectable()
export class InMemoryUserPreferencesRepository
    implements UserPreferencesRepository {
    private readonly preferences: Record<string, UserPreferences> = {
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

    findByUserId(userId: string): UserPreferences {
        return (
            this.preferences[userId] ?? {
                userId,
                emailEnabled: true,
                smsEnabled: false,
                pushEnabled: true,
                marketingConsent: false,
            }
        );
    }
}