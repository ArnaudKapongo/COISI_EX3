export enum EcommerceEventType {
    ORDER_PLACED = 'ORDER_PLACED',
    ORDER_SHIPPED = 'ORDER_SHIPPED',
    ORDER_DELIVERED = 'ORDER_DELIVERED',
    PRODUCT_PROMOTION = 'PRODUCT_PROMOTION',
}

export type EcommerceEvent = {
    eventId: string;
    type: EcommerceEventType;
    userId: string;
    payload: Record<string, unknown>;
};

export function isMarketingEvent(type: EcommerceEventType): boolean {
    return type === EcommerceEventType.PRODUCT_PROMOTION;
}