import { Injectable } from '@nestjs/common';
import { EventDeduplicationStore } from '../domain/ports/event-deduplication-store.port';

@Injectable()
export class InMemoryEventDeduplicationStore
    implements EventDeduplicationStore {
    private readonly processedEventIds = new Set<string>();

    has(eventId: string): boolean {
        return this.processedEventIds.has(eventId);
    }

    markAsProcessed(eventId: string): void {
        this.processedEventIds.add(eventId);
    }
}