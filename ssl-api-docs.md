# Sexy Soul Living API Documentation

**Base URL:** `https://g-gort-api-production.up.railway.app/api`  
**Format:** JSON over HTTPS  
**Auth:** Bearer JWT (`Authorization: Bearer <token>`)

_Last updated: 2025-11-27_

This document describes all REST APIs implemented so far for the **Sexy Soul Living (SSL)** backend.  
It is written for the app/frontend developer **Abdullah** to integrate mobile and web clients.

---

## 1. Auth Module

### 1.1 Register

**POST** `/auth/register`

Create a new user account (default role `user`, membership tier `free`).  
Optionally accepts a `brokerCode` to link the signup to a broker referral.

#### Request Body

```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "username": "johndoe",
  "password": "Password123!",
  "dateOfBirth": "1998-01-01T00:00:00.000Z",
  "role": "user",
  "brokerCode": "SSL-ABC12345"
}
```

- `role` – only `"user"` or `"broker"` are accepted here. `"admin"` is ignored for security (admins are seeded manually).
- `brokerCode` – optional; if valid, a `BrokerReferral` record is created and broker earnings updated.

#### Success Response

```json
{
  "status": "success",
  "message": "Registration successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "_id": "665f...",
      "fullName": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "username": "johndoe",
      "dateOfBirth": "1998-01-01T00:00:00.000Z",
      "role": "user",
      "membershipTier": "free",
      "createdAt": "2025-11-27T...Z",
      "updatedAt": "2025-11-27T...Z"
    }
  }
}
```

---

### 1.2 Login

**POST** `/auth/login`

Authenticate with email + password and receive a JWT.

#### Request Body

```json
{
  "email": "john@example.com",
  "password": "Password123!"
}
```

#### Success Response

Same structure as register:

```json
{
  "status": "success",
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": { "...": "..." }
  }
}
```

Use this token in all protected routes:

```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 2. User Module

User accounts and admin-level user management.

### 2.1 Get My Profile

**GET** `/users/me`  
**Auth:** User (any role)

Returns the current authenticated user (no password).

#### Example Response

```json
{
  "status": "success",
  "message": "User profile fetched",
  "data": {
    "_id": "665f...",
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "username": "johndoe",
    "dateOfBirth": "1998-01-01T00:00:00.000Z",
    "role": "user",
    "membershipTier": "vip"
  }
}
```

---

### 2.2 Update My Profile

**PUT** `/users/me`  
**Auth:** User (any role)

#### Request Body (partial update)

```json
{
  "fullName": "John D.",
  "phone": "+11111111111",
  "username": "johnnyd"
}
```

#### Example Response

```json
{
  "status": "success",
  "message": "User updated",
  "data": {
    "_id": "665f...",
    "fullName": "John D.",
    "phone": "+11111111111",
    "username": "johnnyd",
    "...": "..."
  }
}
```

> Password change can be added later via a dedicated endpoint.

---

### 2.3 Admin – List Users

**GET** `/users`  
**Auth:** Admin

Query params:

- `page` – number (default: `1`)
- `limit` – number (default: `20`)

**Example**

`GET https://g-gort-api-production.up.railway.app/api/users?page=1&limit=20`

Returns paginated list of users.

---

### 2.4 Admin – Get User By ID

**GET** `/users/:id`  
**Auth:** Admin

Returns user detail by Mongo `_id`.

---

### 2.5 Admin – Update User Membership

**PATCH** `/users/:id/membership`  
**Auth:** Admin

Update a user’s membership tier directly (bypassing payment / subscription logic).

#### Request Body

```json
{
  "membershipTier": "vip"
}
```

- `membershipTier` – `"free" | "paid" | "vip"`

---

## 3. Membership Module

Membership tiers and subscription management.

### 3.1 Public – Get Membership Plans

**GET** `/memberships/plans`  
**Auth:** Public

Returns active plans (e.g. Free, Paid, VIP).

#### Example Response

```json
{
  "status": "success",
  "message": "Membership plans fetched",
  "data": [
    {
      "_id": "66a1...",
      "name": "Free",
      "key": "free",
      "priceMonthly": 0,
      "currency": "USD",
      "description": "Basic SSL access with limited content.",
      "benefits": ["Basic motivational content", "Lifestyle tips"]
    },
    {
      "_id": "66a1...",
      "name": "Paid Membership",
      "key": "paid",
      "priceMonthly": 24,
      "currency": "USD",
      "description": "Unlock premium SSL features & PTM discounts.",
      "benefits": ["Premium founder content", "PTM discounts"]
    }
  ]
}
```

---

### 3.2 Get My Membership

**GET** `/memberships/me`  
**Auth:** User

Returns current user’s membership tier + latest subscription record.

#### Example Response

```json
{
  "status": "success",
  "message": "Membership info fetched",
  "data": {
    "user": {
      "_id": "665f...",
      "fullName": "John Doe",
      "email": "john@example.com",
      "membershipTier": "vip"
    },
    "latestSubscription": {
      "_id": "66a2...",
      "status": "active",
      "plan": {
        "_id": "66a1...",
        "key": "vip",
        "name": "VIP Membership"
      },
      "provider": "manual",
      "startedAt": "2025-11-27T...Z"
    }
  }
}
```

---

### 3.3 Subscribe / Change Plan

**POST** `/memberships/subscribe`  
**Auth:** User

For now, this endpoint **directly changes** the user’s tier and creates a `Subscription` record (payment integration to be added later).

#### Request Body

```json
{
  "planKey": "vip"
}
```

- `planKey` – `"free" | "paid" | "vip"`

#### Response

```json
{
  "status": "success",
  "message": "Subscription updated",
  "data": {
    "subscription": { "...": "..." },
    "membership": {
      "user": { "membershipTier": "vip", "...": "..." },
      "latestSubscription": { "...": "..." }
    }
  }
}
```

---

### 3.4 Admin – Get All Plans

**GET** `/memberships/admin/plans`  
**Auth:** Admin

Returns all plans, including inactive ones.

---

### 3.5 Admin – Create Plan

**POST** `/memberships/admin/plans`  
**Auth:** Admin

#### Request Body

```json
{
  "name": "VIP Membership",
  "key": "vip",
  "priceMonthly": 99,
  "currency": "USD",
  "description": "High-touch mentorship and deepest discounts.",
  "benefits": [
    "1:1 mentorship with founders",
    "Priority event invites",
    "Deeper PTM promotions"
  ]
}
```

---

### 3.6 Admin – Update Plan

**PUT** `/memberships/admin/plans/:id`  
**Auth:** Admin

Update any plan fields (price, description, benefits, `isActive`, etc.).

---

## 4. Broker & Referral Module

Broker opportunities and referral tracking.

### 4.1 Apply As Broker

**POST** `/brokers/apply`  
**Auth:** User

Turns a user into a broker (creates `BrokerProfile`).

#### Request Body

```json
{
  "notes": "I want to sell SSL memberships in my city."
}
```

#### Response

```json
{
  "status": "success",
  "message": "Broker application submitted",
  "data": {
    "_id": "66b0...",
    "user": "665f...",
    "brokerCode": "SSL-ABCD1234",
    "status": "pending",
    "totalEarnings": 0,
    "availableBalance": 0,
    "totalReferrals": 0
  }
}
```

> Admin later changes `status` from `pending` → `approved` to allow commissions.

---

### 4.2 Get My Broker Profile

**GET** `/brokers/me`  
**Auth:** Broker user

Returns the broker profile linked to the current user.

---

### 4.3 Broker Dashboard (Summary + Recent Referrals)

**GET** `/brokers/me/dashboard`  
**Auth:** Broker user

#### Example Response

```json
{
  "status": "success",
  "message": "Broker dashboard fetched",
  "data": {
    "profile": {
      "_id": "66b0...",
      "brokerCode": "SSL-ABCD1234",
      "status": "approved",
      "totalEarnings": 90,
      "availableBalance": 60,
      "totalReferrals": 3
    },
    "summary": {
      "totalReferrals": 3,
      "totalEarnings": 90,
      "availableBalance": 60,
      "recordedReferrals": 3
    },
    "recentReferrals": [
      {
        "_id": "66b1...",
        "amount": 30,
        "status": "earned",
        "referredUser": {
          "_id": "66aa...",
          "fullName": "Referred User",
          "email": "ref1@example.com",
          "membershipTier": "paid"
        }
      }
    ]
  }
}
```

---

### 4.4 Get My Broker Referrals (Paginated)

**GET** `/brokers/me/referrals`  
**Auth:** Broker user

Query params:

- `page` – default `1`
- `limit` – default `20`

Example:  
`GET /brokers/me/referrals?page=1&limit=20`

---

### 4.5 Admin – List Brokers

**GET** `/brokers/admin`  
**Auth:** Admin

Query params:

- `status` – `"pending" | "approved" | "suspended"` (optional)
- `page`, `limit`

Example:  
`GET /brokers/admin?status=approved&page=1&limit=20`

---

### 4.6 Admin – Get Broker By ID

**GET** `/brokers/admin/:id`  
**Auth:** Admin

Returns a single broker profile with linked user information.

---

### 4.7 Admin – Update Broker Status

**PATCH** `/brokers/admin/:id/status`  
**Auth:** Admin

#### Request Body

```json
{
  "status": "approved"
}
```

- `status` – `"pending" | "approved" | "suspended"`

---

## 5. Events & Networking Module

Event calendar, RSVPs, and membership-gated access.

### 5.1 Public – Upcoming Events (Free)

**GET** `/events/public/upcoming`  
**Auth:** Public

Query params:

- `page` – default `1`
- `limit` – default `10`
- `from` – optional ISO date
- `to` – optional ISO date
- `type` – optional; one of `"luxury" | "business" | "retreat" | "networking" | "other"`

Returns only `accessTier = "free"` events.

---

### 5.2 User – Upcoming Events by Membership Tier

**GET** `/events`  
**Auth:** User

Same query params as above.

- If user is `free` – sees only free events.
- If user is `paid` – sees `free + paid` events.
- If user is `vip` – sees `free + paid + vip` events.

---

### 5.3 User – Get Event Details

**GET** `/events/:id`  
**Auth:** User

- Checks event `isPublished`.
- Checks if user’s `membershipTier` is >= event `accessTier`.
  - If not allowed → `403` (`"Your membership tier cannot access this event"`).

---

### 5.4 User – RSVP to Event

**POST** `/events/:id/rsvp`  
**Auth:** User

#### Request Body

```json
{
  "status": "going",
  "remindersEnabled": true
}
```

- `status` – `"going" | "interested" | "cancelled"`
- `remindersEnabled` – boolean (default `true`)

Also enforces capacity if `capacity` defined on event (when status is `going`).

---

### 5.5 User – Get My RSVPs

**GET** `/events/me/rsvps`  
**Auth:** User

Query params:

- `page` – default `1`
- `limit` – default `20`

Returns list of RSVPs with populated event objects.

---

### 5.6 Admin – List Events

**GET** `/events/admin`  
**Auth:** Admin

Query params:

- `page`, `limit`
- `from`, `to` – ISO dates (optional)
- `type` – `"luxury" | "business" | "retreat" | "networking" | "other"`
- `accessTier` – `"free" | "paid" | "vip"`
- `isPublished` – `"true" | "false"`

---

### 5.7 Admin – Create Event

**POST** `/events/admin`  
**Auth:** Admin

#### Request Body

```json
{
  "title": "VIP Dubai Luxury Networking Night",
  "description": "Exclusive rooftop event with SSL founders and investors.",
  "location": "Dubai Marina, UAE",
  "isOnline": false,
  "joinLink": null,
  "startAt": "2025-02-10T18:00:00.000Z",
  "endAt": "2025-02-10T23:00:00.000Z",
  "type": "networking",
  "accessTier": "vip",
  "capacity": 100,
  "tags": ["luxury", "vip", "networking"],
  "coverImageUrl": "https://example.com/images/dubai-vip-night.jpg",
  "isPublished": true
}
```

- `startAt` must be before `endAt`, otherwise `400`.

---

### 5.8 Admin – Update Event

**PUT** `/events/admin/:id`  
**Auth:** Admin

Body: any subset of event fields (`title`, `description`, `location`, `accessTier`, `capacity`, `isPublished`, etc.).

---

### 5.9 Admin – Get Event By ID

**GET** `/events/admin/:id`  
**Auth:** Admin

Returns raw event document (including unpublished events).

---

### 5.10 Admin – Get Event RSVPs

**GET** `/events/admin/:id/rsvps`  
**Auth:** Admin

Query params:

- `page` – default `1`
- `limit` – default `50`

Returns RSVPs with populated user info (name, email, membershipTier).

---

## 6. Common Patterns & Error Format

### 6.1 Success Wrapper

All successful responses follow this pattern:

```json
{
  "status": "success",
  "message": "Human readable message",
  "data": { }
}
```

(`data` may be an object, array, or pagination object.)

---

### 6.2 Error Wrapper

Errors from `AppError` typically look like:

```json
{
  "status": "error",
  "message": "Invalid credentials"
}
```

With appropriate HTTP status codes:

- `400` – validation / bad request  
- `401` – unauthorized (missing / invalid token)  
- `403` – forbidden (role / membership not allowed)  
- `404` – not found  
- `500` – internal server error  

---

## 7. Roles & Membership Tiers Summary

### Roles

- `user` – normal app user  
- `broker` – user with broker profile (can access broker endpoints after applying)  
- `admin` – full access to admin APIs (users, plans, brokers, events)  

### Membership Tiers

- `free` – basic app access, free content/events, limited Skool/community  
- `paid` – premium content, networking, PTM discount access  
- `vip` – 1:1 mentorship, priority events, deeper discounts  

Membership tier is stored on the user and also used inside JWT; `requireAuth` reloads the user from MongoDB to keep membership tier always fresh after upgrades.

---

## 8. Base URL Recap

All routes above are relative to:

```text
https://g-gort-api-production.up.railway.app/api
```

Example full URLs:

- `https://g-gort-api-production.up.railway.app/api/auth/login`  
- `https://g-gort-api-production.up.railway.app/api/users/me`  
- `https://g-gort-api-production.up.railway.app/api/memberships/subscribe`  
- `https://g-gort-api-production.up.railway.app/api/brokers/me`  
- `https://g-gort-api-production.up.railway.app/api/events/public/upcoming`  
