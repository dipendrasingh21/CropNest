# CropNest API Setup Guide

## Overview

Yeh guide batati hai ki CropNest backend mein jo external services add kiye gaye hain, unhe kaise configure karna hai. Isme Razorpay (Payment), Google Maps (GPS), Firebase (Push Notifications), aur MQTT (IoT) ka setup explain kiya gaya hai.

---

## Table of Contents

1. [Razorpay Payment Gateway Setup](#1-razorpay-payment-gateway-setup)
2. [Google Maps API Setup](#2-google-maps-api-setup)
3. [Firebase Cloud Messaging (FCM) Setup](#3-firebase-cloud-messaging-fcm-setup)
4. [MQTT Broker Setup](#4-mqtt-broker-setup)
5. [Environment Configuration](#5-environment-configuration)
6. [Database Migration](#6-database-migration)
7. [Testing the APIs](#7-testing-the-apis)
8. [Security, Verification, and Privacy APIs](#security-verification-and-privacy-apis)

---

## Security, Verification, and Privacy APIs

### Environment and migration

Set `MFA_ENCRYPTION_KEY` and `BLACKLIST_HASH_KEY` to different randomly generated secrets with at least 32 characters. Production startup requires both. MFA TOTP secrets are encrypted at rest; blacklist identifiers are HMACed before storage. Do not reuse `JWT_SECRET`.

The admin router checks each endpoint's granular permission. `SUPER_ADMIN` has full control; legacy `ADMIN` accounts require explicit `AdminPermissionAssignment` grants. Every destructive/sensitive admin mutation requires an enabled `UserMFA`, `x-mfa-code`, and a meaningful `x-audit-reason` (10-1000 characters); the reason is written to `ImmutableAuditLog`.

Before deployment, check the migration status, take a database backup, and deploy the pending migrations. Prisma applies migrations in timestamp order, so the two security migrations run in this order:

```bash
npx prisma migrate status
pg_dump --format=custom --file="cropnest-pre-security.dump" "$DATABASE_URL"
npx prisma migrate deploy
npx prisma generate
```

The migrations are `20261226090000_add_unverified_status` followed by `20261226100000_add_security_platform_controls`. The latter also seeds initial Potato, Tomato, Onion, and Apple safe bands. `migrate deploy` applies all pending migrations, so stop if `migrate status` shows unrelated pending migrations. The migration backfills each existing user's current role as a `GLOBAL` assignment.

PowerShell commands for separate 32+ character secrets and a timestamped database backup:

```powershell
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$mfaBytes = New-Object byte[] 48
$blacklistBytes = New-Object byte[] 48
$rng.GetBytes($mfaBytes)
$rng.GetBytes($blacklistBytes)
$MFA_ENCRYPTION_KEY = [Convert]::ToBase64String($mfaBytes)
$BLACKLIST_HASH_KEY = [Convert]::ToBase64String($blacklistBytes)
[pscustomobject]@{ MFA_ENCRYPTION_KEY = $MFA_ENCRYPTION_KEY; BLACKLIST_HASH_KEY = $BLACKLIST_HASH_KEY }
$rng.Dispose()

$backupPath = Join-Path (Get-Location) ("cropnest-pre-security-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".dump")
pg_dump --format=custom --file="$backupPath" "$env:DATABASE_URL"
if ($LASTEXITCODE -ne 0) { throw "Database backup failed; do not apply migrations." }
npx prisma migrate status
if ($LASTEXITCODE -ne 0) { throw "Migration status check failed; do not apply migrations." }
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) { throw "Migration deployment failed." }
npx prisma generate
if ($LASTEXITCODE -ne 0) { throw "Prisma Client generation failed." }
```

Store the generated values in the deployment secret manager; do not commit them or write them into tracked files.

### Role switching

| API Endpoint                        | Method | Description                                                            |
| ----------------------------------- | ------ | ---------------------------------------------------------------------- |
| `/api/v1/auth/roles`                | GET    | List the caller's active role and scope assignments                    |
| `/api/v1/auth/switch-role`          | POST   | Rotate the refresh session and issue tokens for an assigned role/scope |
| `/api/v1/admin/users/:userId/roles` | POST   | Super Admin assigns a role; requires MFA and an audit reason           |
| `/api/v1/admin/users/:userId/roles` | DELETE | Super Admin revokes a role; last active role cannot be revoked         |

Switch-role request body:

```json
{
  "refreshToken": "current-refresh-token",
  "role": "FPO",
  "scopeKey": "GLOBAL"
}
```

Role grant/revoke requests accept `role`, `scopeKey`, and `auditReason` (minimum 10 characters). Protected mutations require `x-mfa-code` and `x-audit-reason` headers. A successful role switch rotates the supplied refresh token; replace both client tokens.

### Super Admin MFA and sensitive actions

| API Endpoint                                        | Method  | Description                                                                                                            |
| --------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------- |
| `/api/v1/admin/mfa/setup`                           | POST    | Begin authenticator-app setup; returns a one-time TOTP secret and `otpauth://` URI                                     |
| `/api/v1/admin/mfa/verify`                          | POST    | Verify the six-digit setup code and enable MFA                                                                         |
| `/api/v1/admin/settings/commissions`                | PUT     | Requires enabled MFA and `x-audit-reason`                                                                              |
| `/api/v1/admin/settings/fees`                       | GET/PUT | Read or replace commission, service, convenience, and cancellation fee schedules; PUT requires MFA and an audit reason |
| `/api/v1/admin/settings/fpo-discount-tiers`         | GET/PUT | Read or replace FPO bulk-discount tiers; PUT requires MFA and an audit reason                                          |
| `/api/v1/admin/users/:userId/enforcement`           | POST    | Apply a graduated enforcement tier; requires MFA and an audit reason                                                   |
| `/api/v1/admin/users/:userId/reactivate`            | POST    | Reactivate after verified corrective evidence; requires MFA and an audit reason; enters 14-day monitored status        |
| `/api/v1/admin/users/:userId/restore`               | POST    | Legacy alias for evidence-based reactivation; same MFA and evidence requirements                                       |
| `/api/v1/admin/users/:userId/appeal/review`         | POST    | Super Admin reviews an appeal; approval requires verified corrective evidence and starts monitored status              |
| `/api/v1/admin/users/:userId/verification`          | POST    | Verification Officer reviews a lifecycle transition                                                                    |
| `/api/v1/admin/users/:userId/verification/override` | POST    | Super Admin manual verification override for 1-30 days; requires MFA and an audit reason                               |
| `/api/v1/admin/users/:userId/ban`                   | POST    | Existing legacy endpoint applies a 15-day temporary suspension, not a permanent ban                                    |

MFA verification request body is `{ "code": "123456" }`. A configured encryption key is mandatory to start setup. Store the authenticator seed securely and never log or share it.

Enforcement body example:

```json
{
  "tier": "TEMPORARY_SUSPENSION",
  "reason": "Repeated verified safety violations",
  "expiresAt": "2026-12-31T12:00:00.000Z",
  "auditReason": "Case review and supporting evidence confirmed"
}
```

`TEMPORARY_SUSPENSION` requires a future `expiresAt`; its expiry restores only listings and vehicles this action hid or disabled. A permanent ban can include `blacklistIdentities` entries with type `PAN`, `GST`, or `VEHICLE_RC`; the account phone is included automatically when present. Raw identifiers are not stored in the blacklist table. Reactivation requires at least one document owned by the account with `verificationStatus: VERIFIED`; sessions are revoked and the account remains `MONITORED` for 14 days.

Verification review body fields are `status`, `documentType`, optional `reviewNotes`, and `auditReason`. A manual override body uses `documentType`, `overrideDays` (1-30), `overrideReason`, and `auditReason`. Scheduled jobs expire overrides and monitored periods.

Admin config PUT bodies use `{ "schedules": [...], "auditReason": "..." }` for `/settings/fees` and `{ "tiers": [...], "auditReason": "..." }` for `/settings/fpo-discount-tiers`. Super Admin mutations require both `x-mfa-code` and `x-audit-reason` headers in addition to the body reason.

### Consent and Data Principal requests

| API Endpoint                                             | Method | Description                                                                |
| -------------------------------------------------------- | ------ | -------------------------------------------------------------------------- |
| `/api/v1/privacy/terms`                                  | GET    | List current policy versions                                               |
| `/api/v1/privacy/consents`                               | POST   | Accept a currently active policy version and record IP/device metadata     |
| `/api/v1/privacy/consents/withdraw`                      | POST   | Withdraw a consent record                                                  |
| `/api/v1/privacy/me`                                     | GET    | Return the authenticated user's personal-data summary                      |
| `/api/v1/privacy/data-requests`                          | POST   | Return an access summary or queue a correction/erasure request             |
| `/api/v1/privacy/data-requests`                          | GET    | List the caller's request statuses                                         |
| `/api/v1/admin/privacy/terms-versions`                   | POST   | Super Admin activates a policy version; requires MFA and an audit reason   |
| `/api/v1/admin/privacy/data-requests`                    | GET    | List Data Principal correction/erasure requests for review                 |
| `/api/v1/admin/privacy/data-requests/:requestId/approve` | POST   | Approve a correction or erasure request; requires MFA and `x-audit-reason` |
| `/api/v1/admin/privacy/data-requests/:requestId/execute` | POST   | Execute an approved request; requires MFA and `x-audit-reason`             |

Accept-consent body: `{ "termsVersionId": "...", "consentType": "TERMS_OF_SERVICE", "deviceMetadata": {} }`. When active Terms or Privacy versions change, authenticated requests outside `/auth`, `/privacy`, and the payment webhook are blocked with HTTP `451` and code `RECONSENT_REQUIRED` until the user accepts both current versions.

Correction and erasure requests are queued for review and require separate admin approval and execution. Corrections are limited to name, email, phone, and HTTPS avatar URL. Erasure anonymizes eligible account identity fields and disables the account; immutable audit, payment/escrow, and statutory records are retained. Access requests return the user-scoped data summary immediately.

### Dispatch, ePOD, escrow freeze, and settlement APIs

| API Endpoint                                                | Method | Description                                                                                                                     |
| ----------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `/api/v1/transporter/transports/:transportId/dispatch-pass` | POST   | Transporter issues a dispatch pass with QR, hashed 6-digit OTP fallback, gross/tare weights, geolocation, and optional evidence |
| `/api/v1/buyer/transports/:transportId/epod`                | POST   | Buyer confirms QR or OTP plus destination dual weights and geotagged evidence                                                   |
| `/api/v1/disputes`                                          | POST   | A buyer dispute raised within 24 hours of ePOD freezes the escrow account                                                       |

Dispatch-pass body includes `grossWeightKg`, `tareWeightKg`, `latitude`, `longitude`, optional `moisturePercentage`, `imageUrl`, `weighSlipUrl`, and optional `partialAdvancePercentage`. The QR value and OTP are returned once by the API. Only the OTP hash is stored.

ePOD body includes `confirmationMethod`, `confirmationCode`, destination gross/tare weights, latitude/longitude, optional moisture and evidence URLs. Weight variance beyond `platform:escrow:variance.maxWeightVariancePercentage` or moisture variance beyond `platform:escrow:variance.maxMoisturePercentage` creates an escrow freeze. Defaults are 2% and 3%.

Confirmed, uncontested ePOD creates payout ledger splits for Farmer, Transporter, Storage Owner where eligible storage accruals exist, and Platform. Farmer and transporter entries become `READY_FOR_PSP` at T+2; platform/storage entries become ready at T+1. This is an internal ledger state only; no bank transfer is initiated or marked completed.

**Settlement limitation:** `EscrowAccount` and `PayoutSplit` writes are disabled by default. Set `ESCROW_LEDGER_MODE=internal` only to enable internal bookkeeping; this does not place funds in a regulated escrow account or execute Razorpay Route transfers. In internal mode, ePOD payout splits remain held until the 24-hour dispute window passes with no active dispute or variance freeze. Provider-confirmed refunds adjust the internal refund balance and unsettled payout allocations. Actual custody and money movement require regulated PSP/Razorpay Route credentials and implementation. No fake real-money transfer is performed.

### Dynamic booking and order fees

Order/cart checkout applies the latest active `SERVICE` and `CONVENIENCE` `FeeSchedule`; verified FPO members receive the matching active `FPODiscountTier` discount by order volume. Storage bookings use the same configured platform fee calculation. Transport bookings store their configured platform fee separately from carrier price. Storage and transport cancellation fees are read from the active `CANCELLATION` schedule. An absent schedule means zero fee; invalid tiered schedules fail explicitly rather than falling back to a hardcoded rate.

Tiered fee `conditions` use a `tiers` array with `minAmount`, optional `maxAmount`, and percentage `rateValue`, for example `{ "tiers": [{ "minAmount": 0, "maxAmount": 9999, "rateValue": 2 }, { "minAmount": 10000, "rateValue": 1.5 }] }`.

### Operations handoffs and commodity IoT bands

Temporary suspension or permanent ban of an operator with active trips or storage bookings creates an `OperationsHandoff` and notifies active Operations Managers. Telemetry checks active bookings in the monitored chamber against seeded commodity bands; when no supported commodity is stored, chamber/facility thresholds remain the fallback.

---

## 1. Razorpay Payment Gateway Setup

Razorpay India ka sabse popular payment gateway hai. Isse payments process karne ke liye setup karna padega.

### Step 1: Razorpay Account Create Karein

1. [Razorpay website](https://razorpay.com/) par jayein
2. "Sign Up" par click karein
3. Apna business details fill karein
4. Email verification karein
5. KYC complete karein (production ke liye, testing ke liye sandbox use karein)

### Step 2: API Keys Generate Karein

1. Dashboard mein login karein
2. Settings → API Keys par jayein
3. Generate new key pair karein
4. **Key ID** aur **Key Secret** note kar lein

### Step 3: Webhook Setup

1. Settings → Webhooks par jayein
2. New webhook add karein
3. Webhook URL: `https://your-domain.com/api/v1/webhooks/payments/razorpay`
4. Events select karein:
   - `payment.captured`
   - `payment.failed`
   - `refund.processed`
5. **Webhook Secret** note kar lein

### Step 4: Environment Variables Add Karein

Apne `.env` file mein ye variables add karein:

```env
# Razorpay Payment Gateway
RAZORPAY_KEY_ID=your_key_id_here
RAZORPAY_KEY_SECRET=your_key_secret_here
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret_here
```

### Step 5: Test Payment Flow

1. Razorpay test mode mein payment try karein
2. Test card details use karein:
   - Card Number: `4111 1111 1111 1111`
   - Expiry: Any future date
   - CVV: Any 3 digits
   - Name: Any name

### New Payment APIs

Aapke project mein nayi APIs add ki gayi hain:

| API Endpoint                                       | Method | Description                  |
| -------------------------------------------------- | ------ | ---------------------------- |
| `/api/v1/buyer/payments/:paymentId/razorpay-order` | POST   | Razorpay order create karein |
| `/api/v1/buyer/payments/:paymentId/verify`         | POST   | Payment verify karein        |
| `/api/v1/buyer/payments/:paymentId/refund`         | POST   | Refund process karein        |
| `/api/v1/buyer/payments/:paymentId/retry`          | POST   | Failed payment retry karein  |
| `/api/v1/webhooks/payments/razorpay`               | POST   | Razorpay webhook endpoint    |

Farmer payment status ko manually update karne wala endpoint available nahi hai. Payment success Razorpay verification/webhook se aata hai; audited admin status overrides (processing/success/failure only) ke liye `/api/v1/admin/payments/:paymentId/status` par admin permission, MFA, aur audit reason required hain. Refund status provider-confirmed refund flow se hi update hota hai.

---

## 2. Google Maps API Setup

GPS tracking aur location services ke liye Google Maps API chahiye.

### Step 1: Google Cloud Console

1. [Google Cloud Console](https://console.cloud.google.com/) par jayein
2. New project create karein ya existing project select karein
3. APIs & Services → Library par jayein

### Step 2: APIs Enable Karein

In APIs ko enable karein:

- Maps JavaScript API
- Places API
- Geocoding API
- Distance Matrix API
- Directions API

### Step 3: API Key Generate Karein

1. APIs & Services → Credentials par jayein
2. "Create Credentials" → "API Key" par click karein
3. API key copy kar lein
4. API key restrict karein:
   - Application restrictions: IP addresses ya HTTP referrers
   - API restrictions: Sirf upar wali APIs allow karein

### Step 4: Environment Variables Add Karein

```env
# Google Maps API
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### Step 5: Geoapify Setup (Already Existing)

CropNest already Geoapify use karta hai, agar aap Google Maps use karna chahte hain to:

1. Geoapify account create karein: https://www.geoapify.com/
2. API key generate karein
3. Environment variable add karein:

```env
GEOAPIFY_API_KEY=your_geoapify_api_key_here
```

### New GPS Tracking APIs

| API Endpoint                                                    | Method | Description                     |
| --------------------------------------------------------------- | ------ | ------------------------------- |
| `/api/v1/transporter/transports/:transportId/location`          | POST   | Location update karein          |
| `/api/v1/buyer/transports/:transportId/tracking`                | GET    | Transport tracking dekhein      |
| `/api/v1/buyer/transports/:transportId/location`                | GET    | Current location dekhein        |
| `/api/v1/buyer/transports/:transportId/eta`                     | GET    | ETA calculate karein            |
| `/api/v1/transporter/transports/:transportId/proof-of-delivery` | POST   | Proof of delivery submit karein |
| `/api/v1/buyer/transports/:transportId/route`                   | GET    | Route history dekhein           |

---

## 3. Firebase Cloud Messaging (FCM) Setup

Push notifications ke liye Firebase setup karna padega.

### Step 1: Firebase Project Create Karein

1. [Firebase Console](https://console.firebase.google.com/) par jayein
2. "Add project" par click karein
3. Project name enter karein
4. Google Analytics enable/disable karein (optional)
5. Project create karein

### Step 2: App Add Karein

#### For Android:

1. Project settings → General par jayein
2. "Add app" → Android icon par click karein
3. Package name enter karein (e.g., `com.cropnest.app`)
4. Register app par click karein
5. `google-services.json` file download karein
6. Android project mein add karein

#### For iOS:

1. Project settings → General par jayein
2. "Add app" → iOS icon par click karein
3. Bundle ID enter karein
4. Register app par click karein
5. `GoogleService-Info.plist` file download karein
6. iOS project mein add karein

### Step 3: Service Account Key Generate Karein

1. Project settings → Service accounts par jayein
2. "Generate new private key" par click karein
3. JSON file download karein
4. **Important:** Is file ko safely store karein, ye sirf server par use hoga

### Step 4: Environment Variables Add Karein

Download ki gayi JSON file ka content copy karke `.env` mein add karein:

```env
# Firebase Cloud Messaging
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account","project_id":"your-project-id",...}
```

**Note:** JSON file ka poora content ek single line mein paste karna hai, ya base64 encode karke store kar sakte hain.

### Step 5: Server Setup

```bash
cd apps/api
npm install firebase-admin
```

### New Push Notification APIs

| API Endpoint                                      | Method | Description                  |
| ------------------------------------------------- | ------ | ---------------------------- |
| `/api/v1/notifications/device-tokens`             | POST   | Device token register karein |
| `/api/v1/notifications/device-tokens`             | GET    | Device tokens list karein    |
| `/api/v1/notifications/device-tokens/:tokenId`    | DELETE | Device token delete karein   |
| `/api/v1/notifications/device-tokens/test`        | POST   | Test notification bhejein    |
| `/api/v1/notifications/device-tokens/subscribe`   | POST   | Topic subscribe karein       |
| `/api/v1/notifications/device-tokens/unsubscribe` | POST   | Topic unsubscribe karein     |

---

## 4. MQTT Broker Setup

IoT devices ke communication ke liye MQTT broker setup karna padega.

### Option 1: Self-Hosted MQTT Broker (Recommended for Testing)

#### Step 1: Mosquitto Install Karein

**Ubuntu/Debian:**

```bash
sudo apt-get update
sudo apt-get install mosquitto mosquitto-clients
```

**Windows:**

```bash
choco install mosquitto
```

**macOS:**

```bash
brew install mosquitto
```

#### Step 2: Configure Mosquitto

Edit `/etc/mosquitto/mosquitto.conf`:

```conf
# Port
listener 1883

# Allow anonymous connections (for testing)
allow_anonymous true

# Persistence
persistence true
persistence_location /var/lib/mosquitto/

# Log destination
log_dest file /var/log/mosquitto/mosquitto.log
```

#### Step 3: Start Mosquitto

```bash
sudo systemctl start mosquitto
sudo systemctl enable mosquitto
```

#### Step 4: Environment Variables Add Karein

```env
# MQTT Broker
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=your_mqtt_username
MQTT_PASSWORD=your_mqtt_password
```

### Option 2: Cloud MQTT Broker (Production)

Popular cloud MQTT brokers:

- [HiveMQ Cloud](https://www.hivemq.com/)
- [CloudMQTT](https://www.cloudmqtt.com/)
- [AWS IoT Core](https://aws.amazon.com/iot-core/)

#### Cloud Broker Setup:

1. Account create karein
2. New cluster/instance create karein
3. Connection details note kar lein:
   - Broker URL
   - Username
   - Password
   - Port

#### Environment Variables:

```env
MQTT_BROKER_URL=mqtts://your-broker-url:8883
MQTT_USERNAME=your_username
MQTT_PASSWORD=your_password
```

### Step 5: Install MQTT Dependencies

```bash
cd apps/api
npm install mqtt
npm install --save-dev @types/mqtt
```

### New IoT MQTT APIs

| API Endpoint                                          | Method | Description                     |
| ----------------------------------------------------- | ------ | ------------------------------- |
| `/api/v1/iot/mqtt/devices/:deviceId/subscribe`        | POST   | Device topic subscribe karein   |
| `/api/v1/iot/mqtt/devices/:deviceId/unsubscribe`      | POST   | Device topic unsubscribe karein |
| `/api/v1/iot/mqtt/devices/:deviceId/command`          | POST   | Command bhejein device ko       |
| `/api/v1/iot/mqtt/devices/:deviceId/alerts/subscribe` | POST   | Device alerts subscribe karein  |
| `/api/v1/iot/mqtt/devices/:deviceId/status`           | GET    | Device status check karein      |
| `/api/v1/iot/mqtt/devices/:deviceId/config`           | POST   | Device config bhejein           |
| `/api/v1/iot/mqtt/devices/:deviceId/firmware-update`  | POST   | Firmware update request karein  |

---

## 5. Environment Configuration

### Complete .env File Example

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/cropnest"

# JWT Secret
JWT_SECRET=your_super_secret_jwt_key_here
JWT_REFRESH_SECRET=your_super_secret_refresh_key_here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Redis
REDIS_URL=redis://localhost:6379

# Razorpay Payment Gateway
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret

# Google Maps API
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GEOAPIFY_API_KEY=your_geoapify_api_key

# Firebase Cloud Messaging
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account","project_id":"your-project-id",...}

# MQTT Broker
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=your_mqtt_username
MQTT_PASSWORD=your_mqtt_password

# Server Configuration
NODE_ENV=development
PORT=3000
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8081

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
AUTH_RATE_LIMIT_MAX_REQUESTS=5

# Trust Proxy (for production behind reverse proxy)
TRUST_PROXY=true
```

### .env.example File Update

Apne `.env.example` file mein nayi variables add karein:

```env
# Razorpay Payment Gateway
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# Google Maps API
GOOGLE_MAPS_API_KEY=
GEOAPIFY_API_KEY=

# Firebase Cloud Messaging
FIREBASE_SERVICE_ACCOUNT_KEY=

# MQTT Broker
MQTT_BROKER_URL=
MQTT_USERNAME=
MQTT_PASSWORD=
```

---

## 6. Database Migration

Naye database fields add kiye gaye hain, migration run karna padega.

### Step 1: Dependencies Install Karein

```bash
cd apps/api
npm install
```

### Step 2: Prisma Generate Karein

```bash
npm run prisma:generate
```

### Step 3: Migration Create Karein

```bash
npm run prisma:migrate
```

### Step 4: Seed Database (Optional)

```bash
npm run prisma:seed
```

### New Database Tables/Fields

1. **TransportBooking** - Nayi fields add kiye:
   - `currentLatitude`, `currentLongitude`
   - `pickupLatitude`, `pickupLongitude`
   - `deliveryLatitude`, `deliveryLongitude`
   - `lastLocationUpdateAt`
   - Proof of delivery fields

2. **TransportRoute** - Naya table:
   - Route points tracking ke liye

3. **TransportRoutePoint** - Naya table:
   - GPS location history

4. **DeviceToken** - Naya table:
   - Push notification device tokens
   - Created by migration `20261226120000_add_device_tokens_and_escrow_refund_state`
5. **Payment** - `refundedAmount` tracks cumulative provider-confirmed refunds; added by migration `20261226130000_add_payment_refunded_amount`.
6. **EscrowAccount** - `refundedAmount` tracks ledger refunds; escrow states include `PARTIALLY_REFUNDED` and `REFUNDED`.

---

## 7. Testing the APIs

### 1. Payment Gateway Test

```bash
# Create payment
curl -X POST http://localhost:3000/api/v1/buyer/payments \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "order_id_here",
    "type": "MARKETPLACE_ORDER"
  }'

# Create Razorpay order
curl -X POST http://localhost:3000/api/v1/buyer/payments/PAYMENT_ID/razorpay-order \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Verify payment
curl -X POST http://localhost:3000/api/v1/buyer/payments/PAYMENT_ID/verify \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "razorpayOrderId": "order_XXX",
    "razorpayPaymentId": "pay_XXX",
    "razorpaySignature": "signature_here"
  }'
```

### 2. GPS Tracking Test

```bash
# Update location
curl -X POST http://localhost:3000/api/v1/transporter/transports/TRANSPORT_ID/location \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "latitude": 28.6139,
    "longitude": 77.2090,
    "accuracy": 10,
    "timestamp": "2024-01-01T12:00:00Z"
  }'

# Get tracking
curl -X GET http://localhost:3000/api/v1/buyer/transports/TRANSPORT_ID/tracking \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get ETA
curl -X GET http://localhost:3000/api/v1/buyer/transports/TRANSPORT_ID/eta \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 3. Push Notification Test

```bash
# Register device token
curl -X POST http://localhost:3000/api/v1/notifications/device-tokens \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "token": "device_token_here",
    "platform": "ANDROID",
    "deviceId": "unique_device_id"
  }'

# Send test notification
curl -X POST http://localhost:3000/api/v1/notifications/device-tokens/test \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "token": "device_token_here"
  }'
```

### 4. IoT MQTT Test

```bash
# Subscribe to device
curl -X POST http://localhost:3000/api/v1/iot/mqtt/devices/DEVICE_ID/subscribe \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Send command to device
curl -X POST http://localhost:3000/api/v1/iot/mqtt/devices/DEVICE_ID/command \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "command": "CONFIG",
    "payload": {
      "temperatureThreshold": 25
    }
  }'

# Get device status
curl -X GET http://localhost:3000/api/v1/iot/mqtt/devices/DEVICE_ID/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 8. Production Deployment Checklist

### Security

- [ ] API keys ko environment variables mein store karein
- [ ] `.env` file ko `.gitignore` mein add karein
- [ ] HTTPS enable karein
- [ ] CORS properly configure karein
- [ ] Rate limiting enable karein
- [ ] JWT secrets strong rakhein

### Database

- [ ] Production database use karein
- [ ] Database backups setup karein
- [ ] Connection pooling configure karein
- [ ] SSL/TLS enable karein

### External Services

- [ ] Razorpay production keys use karein
- [ ] Firebase production project use karein
- [ ] MQTT broker properly secure karein
- [ ] Google Maps API quotas monitor karein

### Monitoring

- [ ] Application logging setup karein
- [ ] Error tracking (Sentry) add karein
- [ ] Uptime monitoring setup karein
- [ ] Performance monitoring add karein

---

## 9. Troubleshooting

### Razorpay Issues

**Problem:** Webhook not receiving
**Solution:**

- Webhook URL check karein (publicly accessible hona chahiye)
- Webhook secret verify karein
- Server logs check karein

### GPS Tracking Issues

**Problem:** Location updates not working
**Solution:**

- GPS permission check karein (mobile app mein)
- Location accuracy verify karein
- MQTT broker running hai ya nahi check karein

### Push Notification Issues

**Problem:** Notifications not receiving
**Solution:**

- Device token valid hai ya nahi check karein
- Firebase service account key verify karein
- Network connection check karein
- Background permissions check karein (mobile app mein)

### MQTT Issues

**Problem:** Device not connecting
**Solution:**

- MQTT broker running hai ya nahi check karein
- Port check karein (1883 ya 8883)
- Username/password verify karein
- Firewall rules check karein

---

## 10. Support aur Resources

### Official Documentation

- [Razorpay Documentation](https://razorpay.com/docs/)
- [Google Maps API Documentation](https://developers.google.com/maps)
- [Firebase Documentation](https://firebase.google.com/docs)
- [MQTT Protocol](https://mqtt.org/)

### CropNest Resources

- Backend Audit Report: `BACKEND_AUDIT_REPORT.md`
- Implementation Status: `IMPLEMENTATION_STATUS.md`
- API Documentation: `docs/api/README.md`

---

## Summary

Is guide ke baad aap:

✅ Razorpay payment gateway integrate kar sakte hain
✅ GPS tracking setup kar sakte hain
✅ Push notifications enable kar sakte hain
✅ IoT devices connect kar sakte hain
✅ Production deploy kar sakte hain

Agar koi issue aaye to troubleshooting section check karein ya official documentation refer karein.

**Happy Coding! 🚀**
