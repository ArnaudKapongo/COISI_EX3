export const EVENT_DEDUPLICATION_STORE = Symbol('EVENT_DEDUPLICATION_STORE');

export interface EventDeduplicationStore {
    has(eventId: string): boolean;
    markAsProcessed(eventId: string): void;
}