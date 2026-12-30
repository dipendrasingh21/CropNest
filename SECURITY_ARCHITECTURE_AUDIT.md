# CropNest Backend Security, Payments, and DPDP Report

**Date:** 2026-12-26
**Scope:** `apps/api` (Prisma ORM, Node.js/TypeScript)
**Auditor:** Senior Full-Stack Architect & Security Engineer

## Gap Analysis

| Feature                               | Status  | File/Table Found                                                               | Notes                                                                                                                                                   |
| ------------------------------------- | ------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multi-role account and role switching | Partial | `UserRoleAssignment`, auth services/routes                                     | Scoped role switching is implemented; external SSO/OIDC federation remains out of scope                                                                 |
| Admin endpoint RBAC                   | Done    | `admin-permission.middleware.ts`, `admin.routes.ts`, FPO/privacy admin routers | Every `/api/v1/admin/*` route resolves a granular permission; generic `ADMIN` no longer bypasses assignments                                            |
| Resource-scoped admin ABAC            | Partial | `AdminPermissionAssignment`, `UserRoleAssignment`                              | Role/scope assignments exist, but per-resource scope filtering is not implemented for every admin query                                                 |
| Sensitive admin MFA and audit reason  | Done    | `UserMFA`, `sensitive-admin-action.middleware.ts`, `ImmutableAuditLog`         | Sensitive/destructive admin mutations require enabled MFA and a 10-1000 character audit reason, recorded immutably                                      |
| Verification lifecycle                | Done    | `VerificationStatus`, `VerificationRequest`, verification service/routes       | Lifecycle transitions, verified evidence, expiry, and 1-30 day Super Admin overrides are enforced                                                       |
| Graduated enforcement and handoff     | Done    | `EnforcementTier`, `EnforcementAction`, `OperationsHandoff`                    | Tiers, blacklist, session revocation, evidence-based reactivation, and active trip/booking Operations handoffs are implemented                          |
| Permanent-ban identity blacklist      | Done    | `Blacklist`, blacklist utility                                                 | Phone/PAN/GST/vehicle RC values are HMAC-hashed before storage                                                                                          |
| Dynamic SaaS fee configuration        | Done    | `FeeSchedule`, `FPODiscountTier`, order/cart/booking services                  | Configured service/convenience fees, cancellation fees, and eligible FPO volume discounts are applied; no active schedule means no fee                  |
| Immutable audit log                   | Done    | `ImmutableAuditLog`, PostgreSQL trigger                                        | SHA-256 hash and database update/delete trigger protect newly written records                                                                           |
| Internal escrow hold receipt          | Partial | `EscrowAccount`, Razorpay capture logic, `ESCROW_LEDGER_MODE`                  | Internal hold is gated by `ESCROW_LEDGER_MODE=internal`; it is not regulated custody                                                                    |
| Dispatch Pass / ePOD                  | Done    | `DispatchPass`, `ElectronicPOD`, transport routes                              | QR/hash OTP, dual weights, buyer confirmation, server timestamp, geolocation, and evidence are handled                                                  |
| Escrow variance/dispute freeze        | Done    | ePOD logic, dispute service                                                    | 2% weight, 3% moisture, and 24-hour buyer dispute thresholds freeze escrow; current freeze is conservative at whole-account level                       |
| Payout split ledger and scheduling    | Partial | `PayoutSplit`, `PayoutMilestone`, custody service                              | T+1/T+2 entries become `READY_FOR_PSP`; no payout is marked paid or transferred without a regulated PSP                                                 |
| Commodity-specific IoT bands          | Done    | `CommoditySafeBand`, IoT service, security migration                           | Active booking crops use seeded Potato/Tomato/Onion/Apple bands; chamber/facility limits remain fallback                                                |
| DPDP consent and re-consent           | Done    | `ConsentRecord`, `TermsVersion`, privacy routes/middleware                     | Consent, withdrawal, access summary, and HTTP 451 re-consent are implemented                                                                            |
| Admin-approved correction/erasure     | Done    | `DataRequest`, privacy service/admin routes                                    | Separate approval/execution; editable identity fields are allowlisted, account is disabled/anonymized, and financial/audit/tax identifiers are retained |

## Implemented Architecture

### Identity and authorization

- Active role assignments are scoped by `role` and `scopeKey`.
- Refresh sessions retain active role/scope and rotate during role switching.
- Authentication validates account status and active assignment state.
- Feature-restriction middleware blocks listings, bookings, transport creation and FPO payouts.
- Admin permission middleware assigns a required permission to every admin endpoint; `SUPER_ADMIN` is the only unconditional bypass.

### Admin verification and enforcement

| Endpoint                                            | Method      | Purpose                                       |
| --------------------------------------------------- | ----------- | --------------------------------------------- |
| `/api/v1/admin/users/:userId/enforcement`           | POST        | Apply a graduated enforcement tier            |
| `/api/v1/admin/users/:userId/reactivate`            | POST        | Reactivate using verified corrective evidence |
| `/api/v1/admin/users/:userId/restore`               | POST        | Legacy evidence-based alias for reactivation  |
| `/api/v1/admin/users/:userId/appeal/review`         | POST        | Evidence-required appeal approval             |
| `/api/v1/admin/users/:userId/verification`          | POST        | Verification Officer lifecycle review         |
| `/api/v1/admin/users/:userId/verification/override` | POST        | Super Admin 1-30 day verification override    |
| `/api/v1/admin/settings/fees`                       | GET/PUT     | Fee schedule configuration                    |
| `/api/v1/admin/settings/fpo-discount-tiers`         | GET/PUT     | FPO bulk-discount configuration               |
| `/api/v1/admin/users/:userId/roles`                 | POST/DELETE | Grant or revoke scoped roles                  |

All routed sensitive/destructive admin mutations require enabled MFA and a meaningful audit reason. Admin roles can enroll MFA after receiving `FULL_CONTROL`.

### Dispatch and ePOD

| Endpoint                                                    | Method | Purpose                                                     |
| ----------------------------------------------------------- | ------ | ----------------------------------------------------------- |
| `/api/v1/transporter/transports/:transportId/dispatch-pass` | POST   | Issue QR/hashed OTP pass and capture gross/tare weights     |
| `/api/v1/buyer/transports/:transportId/epod`                | POST   | Confirm destination weights and buyer QR/OTP evidence       |
| `/api/v1/disputes`                                          | POST   | Buyer quality/weight dispute within 24 hours freezes escrow |

The QR code is returned once. The six-digit OTP is stored only as a SHA-256 hash. ePOD compares destination net weight and moisture against configurable variance thresholds. Default thresholds are 2% weight variance and 3% moisture variance.

### Escrow and payout ledger

- Captured Razorpay payments create internal `EscrowAccount` holds only when `ESCROW_LEDGER_MODE=internal`.
- Confirmed uncontested ePOD creates `PayoutSplit` ledger entries.
- Farmer and transporter entries schedule at T+2.
- Platform and identifiable storage-owner entries schedule at T+1.
- The worker moves due entries to `READY_FOR_PSP` only; it never marks an entry `COMPLETED` or fabricates a bank reference.
- Razorpay Route or another regulated PSP is not used for actual external transfer.

## Prisma Schema and Migrations

Relevant schema additions:

- User and role models: `UserRoleAssignment`, `ActiveRoleSession`, `AdminPermissionAssignment`
- MFA: `UserMFA`
- Enforcement: `EnforcementAction`, `Blacklist`
- Verification: `VerificationRequest`
- Escrow: `EscrowAccount`, `PayoutSplit`, `PayoutMilestone`
- Chain of custody: `DispatchPass`, `ElectronicPOD`
- SaaS configuration: `FeeSchedule`, `FPODiscountTier`
- Operations and cold chain: `OperationsHandoff`, `CommoditySafeBand`
- Booking fees: `StorageBooking.cancellationFee`, `TransportBooking.platformFee`, `TransportBooking.cancellationFee`
- Privacy: `TermsVersion`, `ConsentRecord`, `DataRequest`
- Audit: `ImmutableAuditLog`
- Transport route support: `TransportRoute`, `TransportRoutePoint`, `TransportBooking.routeId`
- Sensor support: `SensorDevice.doorOpenSince`

Schema:

- `apps/api/prisma/schema.prisma`

Migrations:

- `apps/api/prisma/migrations/20261226090000_add_unverified_status/migration.sql`
- `apps/api/prisma/migrations/20261226100000_add_security_platform_controls/migration.sql`

The migrations have not been applied to a database.

## Environment Variables

Production requires separate secrets:

```env
MFA_ENCRYPTION_KEY=<at-least-32-random-characters>
BLACKLIST_HASH_KEY=<different-at-least-32-random-characters>
ESCROW_LEDGER_MODE=disabled
```

Existing payment and service variables remain documented in:

- `apps/api/.env.example`
- `API_SETUP_GUIDE.md`

## Documentation

Created or updated:

- `API_SETUP_GUIDE.md`
- `apps/api/.env.example`
- `SECURITY_ARCHITECTURE_AUDIT.md`

The setup guide documents role switching, MFA, enforcement, verification, privacy consent, dispatch/ePOD, escrow freeze behavior, settlement limitations and endpoint payloads.

## File Manifest

### Updated files

- Documentation/configuration: `API_SETUP_GUIDE.md`, `apps/api/.env.example`, `apps/api/prisma/schema.prisma`, `package-lock.json`, `packages/shared-types/src/auth.ts`, `packages/shared-types/src/user.ts`
- API/bootstrap/auth: `apps/api/src/app.ts`, `apps/api/src/common/utils/jwt.ts`, `apps/api/src/config/env.ts`, `apps/api/src/types/express.d.ts`, `apps/api/src/middleware/auth.middleware.ts`, `apps/api/src/middleware/role.middleware.ts`
- Admin: `apps/api/src/modules/admin/admin-scheduled-jobs.ts`, `apps/api/src/modules/admin/admin-settings.service.ts`, `apps/api/src/modules/admin/admin-users-moderation.controller.ts`, `apps/api/src/modules/admin/admin-users.service.ts`, `apps/api/src/modules/admin/admin.routes.ts`
- Authentication: `apps/api/src/modules/auth/auth.controller.ts`, `apps/api/src/modules/auth/auth.routes.ts`, `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/modules/auth/refresh-session.repository.ts`
- Bookings, cart, disputes, FPO, and marketplace: `apps/api/src/modules/bookings/booking.repository.ts`, `apps/api/src/modules/bookings/booking.service.ts`, `apps/api/src/modules/cart/cart.service.ts`, `apps/api/src/modules/disputes/dispute.routes.ts`, `apps/api/src/modules/disputes/dispute.service.ts`, `apps/api/src/modules/fpo/fpo.routes.ts`, `apps/api/src/modules/marketplace/marketplace.routes.ts`, `apps/api/src/modules/orders/order.service.ts`, `apps/api/src/modules/storage/storage.routes.ts`
- IoT and notifications: `apps/api/src/modules/iot/iot.service.ts`, `apps/api/src/modules/iot/mqtt-broker.service.ts`, `apps/api/src/modules/iot/mqtt.controller.ts`, `apps/api/src/modules/notifications/fcm.service.ts`
- Payments: `apps/api/src/modules/payments/payment-webhook.controller.ts`, `apps/api/src/modules/payments/payment.controller.ts`, `apps/api/src/modules/payments/payment.repository.ts`, `apps/api/src/modules/payments/payment.routes.ts`, `apps/api/src/modules/payments/payment.service.ts`, `apps/api/src/modules/payments/razorpay.service.ts`
- Transport and users: `apps/api/src/modules/transport/gps-tracking.service.ts`, `apps/api/src/modules/transport/location.controller.ts`, `apps/api/src/modules/transport/transport.controller.ts`, `apps/api/src/modules/transport/transport.repository.ts`, `apps/api/src/modules/transport/transport.routes.ts`, `apps/api/src/modules/transport/transport.service.ts`, `apps/api/src/modules/users/user.repository.ts`, `apps/api/src/modules/users/user.service.ts`
- Existing tests: `apps/api/tests/auth.middleware.test.ts`, `apps/api/tests/booking.service.test.ts`, `apps/api/tests/dispute.service.test.ts`, `apps/api/tests/iot.service.test.ts`, `apps/api/tests/order.service.test.ts`, `apps/api/tests/payment.service.test.ts`, `apps/api/tests/rbac.middleware.test.ts`

### New files

- Report and migrations: `SECURITY_ARCHITECTURE_AUDIT.md`, `apps/api/prisma/migrations/20261226090000_add_unverified_status/migration.sql`, `apps/api/prisma/migrations/20261226100000_add_security_platform_controls/migration.sql`
- Authorization, enforcement, and audit: `apps/api/src/common/utils/blacklist.ts`, `apps/api/src/middleware/admin-permission.middleware.ts`, `apps/api/src/middleware/feature-restriction.middleware.ts`, `apps/api/src/middleware/mandatory-reconsent.middleware.ts`, `apps/api/src/middleware/sensitive-admin-action.middleware.ts`, `apps/api/src/modules/admin/enforcement.controller.ts`, `apps/api/src/modules/admin/enforcement.service.ts`, `apps/api/src/modules/admin/role-assignment.controller.ts`, `apps/api/src/modules/admin/verification.controller.ts`, `apps/api/src/modules/admin/verification.service.ts`, `apps/api/src/modules/audit-logs/immutable-audit-log.service.ts`
- Admin configuration and MFA: `apps/api/src/modules/admin/admin-mfa.controller.ts`, `apps/api/src/modules/admin/admin-platform-config.controller.ts`, `apps/api/src/modules/auth/mfa.service.ts`
- Fees, privacy, custody, and IoT: `apps/api/src/modules/fees/fee.service.ts`, `apps/api/src/modules/privacy/privacy.controller.ts`, `apps/api/src/modules/privacy/privacy.routes.ts`, `apps/api/src/modules/privacy/privacy.service.ts`, `apps/api/src/modules/payments/custody.service.ts`, `apps/api/src/modules/iot/commodity-safe-bands.ts`
- New tests: `apps/api/tests/admin-controls.middleware.test.ts`, `apps/api/tests/custody-workflows.test.ts`, `apps/api/tests/dispute-escrow-freeze.test.ts`, `apps/api/tests/enforcement.workflows.test.ts`, `apps/api/tests/privacy-data-request.test.ts`, `apps/api/tests/reconsent.middleware.test.ts`, `apps/api/tests/security-platform-calculations.test.ts`, `apps/api/tests/verification.lifecycle.test.ts`

## Validation

Validation:

- `npx prisma validate` passed.
- `npm run typecheck` passed.
- Non-integration Jest run: 35 suites and 376 tests passed.
- Full Jest run: 37 suites passed and 24 failed (385 tests passed, 200 failed). The failing integration/E2E suites use a database that has not received the pending migrations; observed schema mismatches include missing `SensorDevice.doorOpenSince` and `User.monitoringEndsAt`. Migrations were not applied because deployment requires a verified backup and migration-status review.
- Migrations were not applied to a database.
- `git diff --check` passed.
- The workspace packages were restored and the Prisma client regenerated.

## Post-Audit Security Fixes

| Area                                        | Verification/result                                                                                                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Refund and retry ownership                  | Refund and retry already resolve payment through `findBuyerPayment(userId, paymentId)`; this ownership path is now covered by focused regression tests |
| Razorpay order/payment matching             | The verify endpoint now checks the persisted `providerOrderId` before provider verification and processing                                             |
| Payment failure webhook matching            | Failed-payment processing now rejects mismatched provider order IDs                                                                                    |
| Razorpay webhook body/signature             | Webhook route now receives raw JSON before `express.json()`; signatures are verified against raw bytes instead of re-serialized JSON                   |
| Captured and failed payment payload parsing | Captured/failed handlers now read `payload.payment.entity` directly instead of looking for a nested `payment` property                                 |
| Refund payload parsing                      | Refund handler now reads `payload.refund.entity` directly                                                                                              |
| GPS tracking ownership                      | Tracking, current location, ETA and route endpoints require the authenticated buyer/farmer/transporter to participate in the transport                 |
| Proof-of-delivery ownership                 | POD submission now requires the authenticated assigned transporter                                                                                     |
| Automatic delivered status                  | 100-meter proximity no longer changes transport status to DELIVERED                                                                                    |
| Delivered status guard                      | Normal status updates require either submitted POD evidence or a confirmed ePOD                                                                        |
| IoT device ownership                        | MQTT commands, configuration and firmware updates require admin access or ownership of the device's storage facility                                   |

Payment, auth and RBAC regression tests are included in the final passing non-integration run.

## Remaining Work and Limitations

- SSO/OIDC and identity-provider federation
- Resource-specific admin ABAC constraints beyond endpoint permission checks
- Actual Razorpay Route or regulated PSP custody and payout transfer
- Customer refund/settlement reconciliation
- Complete buyer dispute adjudication and auto-settlement rules
- Signed weigh-bridge document verification with document provider/storage integration
- Automated legal-retention policy and review of retained tax/business identifiers

## Deployment Notes

1. Back up the production database before applying migrations.
2. Apply `20261226090000_add_unverified_status` before `20261226100000_add_security_platform_controls` using Prisma migrate deploy after confirming no unrelated pending migrations.
3. Deploy separate production secrets for MFA encryption and blacklist hashing.
4. Regenerate Prisma Client after migration deployment.
5. Keep `ESCROW_LEDGER_MODE=disabled` unless explicitly enabling internal bookkeeping. Add a regulated payment/escrow provider before any external payout.
