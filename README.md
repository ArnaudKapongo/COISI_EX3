# Exercice 3 — Système de notification d’événements e-commerce

## Objectif

Ce projet implémente un prototype minimal de système de notification d’événements pour une plateforme e-commerce.

La plateforme peut envoyer différents types d’événements :

* commande passée ;
* commande expédiée ;
* commande livrée ;
* promotion sur un produit consulté récemment.

Le système reçoit ces événements et génère des notifications selon :

* le type d’événement ;
* les préférences utilisateur par canal ;
* le consentement marketing ;
* la déduplication des événements déjà traités.

Les notifications peuvent être envoyées par :

* e-mail ;
* SMS ;
* notification push mobile.

Le prototype reste volontairement simple : les données sont stockées en mémoire et les providers d’envoi sont simulés.

---

## Stack technique

* **Backend** : NestJS + TypeScript
* **Architecture** : Clean Architecture légère
* **Validation** : class-validator / class-transformer
* **Documentation API** : Swagger / OpenAPI
* **Tests** : Jest
* **Stockage prototype** : mémoire
* **Package manager** : pnpm

---

## Livrables

Les livrables demandés sont couverts par ce projet :

1. **Document d’architecture**
   Voir la section [Architecture proposée](#architecture-proposée) et le schéma :
   [`docs/schema-architecture.pdf`](./docs/schema-architecture.pdf)

2. **Liste de questions de clarification**
   Voir la section [Questions de clarification et décisions retenues](#questions-de-clarification-et-décisions-retenues)

3. **Prototype runnable**
   Endpoint disponible : `POST /events`

4. **Section limites**
   Voir la section [Limites et compromis](#limites-et-compromis)

---

## Questions de clarification et décisions retenues

L’énoncé de l’exercice étant volontairement ouvert, plusieurs points ont été clarifiés avant l’implémentation du prototype afin de cadrer le niveau d’attente, éviter la sur-conception et concentrer l’effort sur le cœur du système.

### 1. Structure du prototype

**Question posée :**
Souhaitez-vous une structure simple par modules, ou une séparation plus marquée de type Clean Architecture légère : domaine, cas d’usage, infrastructure et présentation ?

**Réponse retenue :**
Le prototype doit suivre une Clean Architecture légère, avec une séparation claire des responsabilités : domaine, cas d’usage, infrastructure et présentation. L’objectif est de pouvoir lire le cœur métier indépendamment des détails techniques comme les providers d’envoi ou la persistance.

**Décision d’implémentation :**
Le code est organisé en quatre couches :

```txt
domain
application
infrastructure
presentation
```

---

### 2. Tests automatisés

**Question posée :**
Les tests automatisés sont-ils attendus dans le prototype, ou est-ce suffisant de documenter les scénarios critiques ?

**Réponse retenue :**
Quelques tests ciblés sur la logique métier critique suffisent. L’objectif est de couvrir les règles importantes sans chercher une couverture exhaustive.

**Décision d’implémentation :**
Des tests unitaires ciblés ont été ajoutés sur le use case principal `HandleCommerceEventUseCase`.

Les tests couvrent notamment :

* la génération des notifications selon les préférences utilisateur ;
* la déduplication via `eventId` ;
* le blocage des promotions sans consentement marketing ;
* l’envoi sur les bons canaux.

---

### 3. Approche TDD

**Question posée :**
Si les tests sont attendus, est-ce pertinent de partir sur une approche TDD au niveau des use cases, notamment pour tester la gestion des doublons, les préférences utilisateur et la génération des notifications ?

**Réponse retenue :**
Le TDD est apprécié mais pas imposé. La gestion des doublons et les préférences utilisateur sont de bons candidats pour des tests ciblés.

**Décision d’implémentation :**
La logique métier critique est testée au niveau du use case, indépendamment du controller HTTP et des détails d’infrastructure.

---

### 4. Persistance

**Question posée :**
Pour le prototype, une persistance réelle avec base de données est-elle attendue, ou un stockage en mémoire est-il acceptable si l’architecture cible prévoit PostgreSQL ?

**Réponse retenue :**
Un stockage en mémoire est acceptable pour le prototype. Une description du schéma cible PostgreSQL suffit.

**Décision d’implémentation :**
Le prototype utilise un stockage en mémoire pour :

* les événements déjà traités ;
* les préférences utilisateur.

Aucune base de données n’est nécessaire pour lancer le prototype.

---

### 5. Envois e-mail, SMS et push

**Question posée :**
Les envois e-mail/SMS/push peuvent-ils être simulés via des providers fictifs ou des logs, ou faut-il intégrer de vrais providers ?

**Réponse retenue :**
Des mocks ou un outil comme Mailpit conviennent. Le point important est de définir une interface commune pour les différents canaux d’envoi.

**Décision d’implémentation :**
Une interface commune `NotificationSender` a été créée.

Trois providers mockés l’implémentent :

```txt
MockEmailSender
MockSmsSender
MockPushSender
```

Chaque provider simule l’envoi via un `console.log`.

---

### 6. Volume d’événements

**Question posée :**
Quel volume d’événements doit-on considérer pour dimensionner l’architecture cible ?

**Réponse retenue :**
L’architecture cible doit pouvoir absorber des pics de quelques centaines à quelques milliers d’événements par minute.

**Décision d’architecture cible :**
Le prototype reste synchrone et en mémoire, mais une version production devrait introduire une file asynchrone, par exemple avec Redis/BullMQ ou un broker événementiel, afin d’absorber les pics de charge.

---

### 7. Délai et SLA

**Question posée :**
Y a-t-il un délai maximum attendu entre la réception d’un événement et l’envoi de la notification ?

**Réponse retenue :**
Le délai dépend du type d’événement. Il faut proposer des niveaux de SLA différenciés entre notifications transactionnelles et promotionnelles.

**Décision d’architecture cible :**

```txt
Notifications transactionnelles
- priorité haute
- envoi rapide
- objectif : quelques secondes à une minute

Notifications promotionnelles
- priorité plus basse
- envoi différé acceptable
- objectif : quelques minutes
```

---

### 8. Préférences utilisateur par canal

**Question posée :**
Les utilisateurs doivent-ils pouvoir gérer leurs préférences de notification par canal : e-mail, SMS, push ?

**Réponse retenue :**
Oui, les préférences par canal doivent être modélisées explicitement.

**Décision d’implémentation :**
Les préférences utilisateur sont représentées avec les champs suivants :

```txt
emailEnabled
smsEnabled
pushEnabled
```

Ces préférences permettent de déterminer les canaux sur lesquels une notification doit être envoyée.

---

### 9. Consentement marketing

**Question posée :**
Pour les notifications promotionnelles, faut-il prévoir explicitement la gestion du consentement marketing ?

**Réponse retenue :**
Oui, le consentement marketing est important. Il doit être traité explicitement et distingué des notifications transactionnelles. Il est indépendant des préférences de canal.

**Décision d’implémentation :**
Un champ dédié a été ajouté :

```txt
marketingConsent
```

Les événements de type `PRODUCT_PROMOTION` ne génèrent aucune notification si `marketingConsent` vaut `false`.

Les notifications transactionnelles, comme `ORDER_PLACED`, `ORDER_SHIPPED` ou `ORDER_DELIVERED`, ne dépendent pas du consentement marketing.

---

### 10. Déduplication et retries

**Question posée :**
En cas de doublon ou d’échec d’un provider, faut-il que le prototype illustre concrètement la gestion des doublons et les retries ?

**Réponse retenue :**
La déduplication doit être illustrée concrètement, même simplement. Un mécanisme complet de retries n’est pas nécessaire dans le prototype, mais la stratégie doit être décrite dans les limites.

**Décision d’implémentation :**
La déduplication est illustrée avec `eventId`.

Si un événement avec le même `eventId` est reçu plusieurs fois, le système retourne :

```json
{
  "status": "duplicate",
  "notificationsCreated": 0,
  "notifications": []
}
```

Les retries ne sont pas entièrement implémentés dans le prototype. Ils sont décrits dans la section limites et dans la vision cible.

---

## Architecture proposée

Le système est organisé selon une Clean Architecture légère afin de séparer le cœur métier des détails techniques.

Le schéma d’architecture est disponible ici :

[`docs/schema-architecture.pdf`](./docs/schema-architecture.pdf)

L’architecture distingue quatre couches principales :

```txt
presentation
application
domain
infrastructure
```

### Couche `presentation`

La couche `presentation` expose l’API HTTP.

Elle contient :

* le controller `NotificationsController` ;
* le DTO `ReceiveEventDto` ;
* l’endpoint `POST /events`.

Son rôle est de recevoir les événements e-commerce, valider le format de la requête, puis transmettre les données au cas d’usage métier.

### Couche `application`

La couche `application` contient le cas d’usage principal :

```txt
HandleCommerceEventUseCase
```

Ce use case orchestre le traitement d’un événement :

1. vérifier si l’événement a déjà été traité ;
2. récupérer les préférences utilisateur ;
3. vérifier le consentement marketing si nécessaire ;
4. déterminer les canaux de notification à utiliser ;
5. générer les notifications ;
6. appeler les providers d’envoi.

### Couche `domain`

La couche `domain` contient les concepts métier indépendants de NestJS et des détails techniques.

Elle définit notamment :

* les types d’événements e-commerce ;
* les canaux de notification ;
* les notifications ;
* les préférences utilisateur ;
* les ports/interfaces utilisés par le use case.

Les événements supportés sont :

```txt
ORDER_PLACED
ORDER_SHIPPED
ORDER_DELIVERED
PRODUCT_PROMOTION
```

Les canaux supportés sont :

```txt
email
sms
push
```

### Couche `infrastructure`

La couche `infrastructure` contient les implémentations concrètes utilisées par le prototype.

Elle contient :

* un stockage en mémoire pour la déduplication ;
* un repository en mémoire pour les préférences utilisateur ;
* trois providers mockés : e-mail, SMS et push.

Les providers n’envoient pas de vraies notifications. Ils simulent l’envoi avec des logs.

---

## Structure du code

```txt
src/
  main.ts
  app.module.ts

  notifications/
    notifications.module.ts

    domain/
      ecommerce-event.type.ts
      notification-channel.type.ts
      notification.entity.ts
      user-preferences.entity.ts
      ports/
        event-deduplication-store.port.ts
        notification-sender.port.ts
        user-preferences-repository.port.ts

    application/
      use-cases/
        handle-commerce-event.use-case.ts
        handle-commerce-event.use-case.spec.ts

    infrastructure/
      in-memory-event-deduplication.store.ts
      in-memory-user-preferences.repository.ts
      mock-email.sender.ts
      mock-sms.sender.ts
      mock-push.sender.ts

    presentation/
      notifications.controller.ts
      dto/
        receive-event.dto.ts
```

---

## Prototype runnable

Le prototype expose un endpoint principal :

```txt
POST /events
```

Cet endpoint reçoit un événement e-commerce et simule la génération de notifications selon les préférences utilisateur.

Le prototype couvre les cas suivants :

* commande passée ;
* commande expédiée ;
* commande livrée ;
* promotion produit ;
* déduplication via `eventId` ;
* préférences utilisateur par canal ;
* consentement marketing pour les notifications promotionnelles.

---

## Endpoint disponible

### `POST /events`

Reçoit un événement e-commerce et déclenche la génération des notifications associées.

Exemple de body :

```json
{
  "eventId": "event_001",
  "type": "ORDER_PLACED",
  "userId": "user_123",
  "payload": {
    "orderNumber": "CMD-001",
    "totalAmount": 79.99
  }
}
```

Réponse attendue :

```json
{
  "status": "accepted",
  "eventId": "event_001",
  "notificationsCreated": 2,
  "notifications": [
    {
      "userId": "user_123",
      "channel": "email",
      "eventType": "ORDER_PLACED",
      "message": "Votre commande CMD-001 a bien été passée.",
      "status": "sent"
    },
    {
      "userId": "user_123",
      "channel": "push",
      "eventType": "ORDER_PLACED",
      "message": "Votre commande CMD-001 a bien été passée.",
      "status": "sent"
    }
  ]
}
```

---

## Scénarios testables via Swagger

La documentation Swagger est disponible à l’adresse :

```txt
http://localhost:3000/docs
```

Elle permet de tester directement l’endpoint `POST /events`.

### 1. Commande passée

```json
{
  "eventId": "event_001",
  "type": "ORDER_PLACED",
  "userId": "user_123",
  "payload": {
    "orderNumber": "CMD-001",
    "totalAmount": 79.99
  }
}
```

Résultat attendu : deux notifications sont générées, une par e-mail et une par push.

### 2. Déduplication

En renvoyant le même `eventId`, le système retourne :

```json
{
  "status": "duplicate",
  "eventId": "event_001",
  "message": "Event already processed",
  "notificationsCreated": 0,
  "notifications": []
}
```

Ce comportement illustre la déduplication demandée.

### 3. Commande livrée

```json
{
  "eventId": "event_005",
  "type": "ORDER_DELIVERED",
  "userId": "user_456",
  "payload": {
    "orderNumber": "CMD-002"
  }
}
```

Résultat attendu : deux notifications sont générées, une par e-mail et une par SMS.

### 4. Promotion sans consentement marketing

```json
{
  "eventId": "event_006",
  "type": "PRODUCT_PROMOTION",
  "userId": "user_456",
  "payload": {
    "productId": "product_123",
    "discountPercent": 20
  }
}
```

Réponse attendue :

```json
{
  "status": "accepted",
  "eventId": "event_006",
  "message": "Marketing notification skipped because user did not opt in",
  "notificationsCreated": 0,
  "notifications": []
}
```

Ce cas montre que le consentement marketing est bien séparé des préférences de canal.

---

## Tests automatisés

Des tests unitaires ciblés ont été ajoutés sur le use case principal :

```txt
HandleCommerceEventUseCase
```

Les tests couvrent les règles métier critiques :

* création de notifications selon les préférences utilisateur ;
* déduplication via `eventId` ;
* blocage des promotions sans consentement marketing ;
* envoi sur les bons canaux.

Commande pour lancer les tests :

```bash
pnpm test
```

Résultat attendu :

```txt
Test Suites: 1 passed
Tests:       4 passed
```

---

## Lancer le projet

Le prototype ne nécessite pas Docker.

Les données sont stockées en mémoire et les providers e-mail, SMS et push sont simulés.

### Installer les dépendances

```bash
pnpm install
```

### Démarrer l’API

```bash
pnpm start:dev
```

L’API est disponible sur :

```txt
http://localhost:3000
```

La documentation Swagger est disponible sur :

```txt
http://localhost:3000/docs
```

---

## Limites et compromis

Le prototype est volontairement limité afin de rester concentré sur le cœur du système.

### Stockage en mémoire

Les événements traités et les préférences utilisateur sont stockés en mémoire.

Conséquences :

* les données sont perdues au redémarrage ;
* la déduplication ne fonctionne pas entre plusieurs instances ;
* les préférences utilisateur ne sont pas modifiables via API.

Dans une version production, ces données devraient être persistées, par exemple dans PostgreSQL.

### Providers mockés

Les providers e-mail, SMS et push sont simulés avec des mocks.

Ils respectent une interface commune, mais n’appellent pas de vrais services externes.

Dans une version production, ils pourraient être remplacés par :

* SendGrid, Mailjet, Resend ou Amazon SES pour l’e-mail ;
* Twilio ou SMSFactor pour le SMS ;
* Firebase Cloud Messaging ou Apple Push Notification service pour le push.

### Retries non complets

Le prototype n’implémente pas de mécanisme complet de retry.

Une version production devrait gérer :

* le statut des notifications ;
* le nombre de tentatives ;
* le backoff exponentiel ;
* les erreurs temporaires et définitives ;
* une dead-letter queue pour les échecs répétés.

### Traitement synchrone

Le prototype traite l’événement directement dans la requête HTTP.

Pour absorber des pics de plusieurs centaines à plusieurs milliers d’événements par minute, une version production devrait introduire une file asynchrone.

Exemples possibles :

```txt
Redis / BullMQ
RabbitMQ
Kafka
SQS
```

### Déduplication simplifiée

La déduplication est illustrée avec `eventId`.

Dans le prototype, elle repose sur un `Set` en mémoire.

En production, elle devrait être persistée dans une base de données ou dans Redis afin d’être fiable entre plusieurs instances.

---

## Vision cible production

Une architecture cible pourrait s’appuyer sur :

* une API de réception des événements ;
* une base PostgreSQL pour stocker les événements, préférences et notifications ;
* une queue pour absorber les pics de charge ;
* des workers de notification ;
* des providers réels d’e-mail, SMS et push ;
* une stratégie de retry avec backoff ;
* une déduplication persistée ;
* une supervision des échecs d’envoi.

Schéma cible simplifié :

```txt
Plateforme e-commerce
        ↓
POST /events
        ↓
Notification API
        ↓
Queue / Event bus
        ↓
Notification worker
        ↓
Providers e-mail / SMS / push
        ↓
Utilisateur final
```

### SLA proposés

Les SLA peuvent être différenciés selon le type de notification.

```txt
Notifications transactionnelles
- priorité haute
- envoi rapide
- objectif : quelques secondes à une minute

Notifications promotionnelles
- priorité plus basse
- envoi différé acceptable
- objectif : quelques minutes
```

Les événements transactionnels comme `ORDER_PLACED`, `ORDER_SHIPPED` et `ORDER_DELIVERED` doivent être traités en priorité.

Les événements promotionnels comme `PRODUCT_PROMOTION` peuvent être traités de manière différée.
