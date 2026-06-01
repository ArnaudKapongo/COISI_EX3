export type UserPreferences = {
    userId: string;
    emailEnabled: boolean;
    smsEnabled: boolean;
    pushEnabled: boolean;

    /**
     * Consentement marketing indépendant des préférences de canal.
     * Il s’applique uniquement aux notifications promotionnelles.
     */
    marketingConsent: boolean;
};