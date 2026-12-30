# CropNest Admin Control Center — Product Requirements Document

## Overview

- **Summary**: Transform the existing `/admin/settings` placeholder (and surrounding admin experience) into a production-grade Admin Control Center. Upgrade the read-only Users page into a full user-management interface, add Audit Logs and System Health pages, deliver a modern design system harmonized with the CropNest green/nest logo palette, and build all required backend endpoints, Prisma persistence, authorization, and audit recording so every button is real.
- **Purpose**: The current admin panel is limited (read-only Users list, placeholder Settings, no moderation tooling, no audit trail visibility, no platform fee controls). A serious agricultural SaaS requires proper administrative tooling for operations, support, security, and governance.
- **Target Users**: ADMIN-role platform operators. Secondary: support-oriented admin tooling (with RBAC boundaries enforced at the service layer, not only in React).

## Goals

1. Replace `/admin/settings` placeholder with a tabbed Settings page covering Profile & Account, Platform Config (Market Prices), Commission & Fees, Storage & Hub, Notifications, Advanced (Health / Cache / Sync / Reset).
2. Upgrade `/admin/users` from a read-only bare table into a premium, filterable, paginated table with actions, detail drawer, and ban/suspend/restore flows (reasons required).
3. Add `/admin/audit-logs` page that exposes the existing `AuditLog` Prisma model and automatically records every sensitive admin action.
4. Improve `/admin/dashboard` visual hierarchy (sections, cards, quick actions) while still sourcing every metric from real APIs.
5. Deliver a coherent, reusable admin design-system layer harmonized with the CropNest green logo palette (nest green/dark green/earth neutrals) without removing the existing blue accent for links/info.
6. Implement backend-first: every new frontend control must have a corresponding route → controller → validation → service → repository/Prisma → audit → authorization. No fake buttons.
7. Preserve all existing modules and API contracts. No rebuild. No removal of features. No duplicate modules.

## Non-Goals

1. Do **not** build or fake SMS, email, push delivery infrastructure. Notification Preferences exposes configured channels only; unavailable channels are marked "Not Configured".
2. Do **not** invent a real external market-price API provider. If the existing implementation uses local/database storage, expose the "Local/Data Store" source and a sync action that runs local recomputation only.
3. Do **not** add 2FA as a visual-only toggle. No 2FA infrastructure exists, so 2FA is explicitly "Not Configured" in account settings.
4. Do **not** modify the mobile app (`apps/mobile`) in this task.
5. Do **not** alter existing business data (orders/payments/bookings) or existing working financial calculations.
6. Do **not** introduce a second UI framework. The admin frontend uses React + plain CSS (admin.css) with an existing unused `@scs/ui` package; extend the same style.
7. Do **not** implement a fake "Clear Cache" button. Only add it if the backend can connect to the configured Redis client and actually flush relevant keys; otherwise mark it "Not Configured".

## Background & Context

Codebase audit (2026-10-03) evidence:

- Monorepo `smart-cold-storage/` with `apps/api` (Express + Prisma PostgreSQL), `apps/web-admin` (Vite + React 18 + React Router + React Query + Axios), `apps/mobile` (Expo), packages: `@scs/shared-types`, `@scs/validation` (Zod), `@scs/config`, `@scs/ui` (unused Badge/Button/Card/EmptyState/ErrorState/Input/Loading/Modal).
- Prisma enums `UserRole { FARMER, BUYER, STORAGE_OWNER, TRANSPORTER, FPO, ADMIN }` and `UserStatus { ACTIVE, INACTIVE, SUSPENDED, PENDING }` and `VerificationStatus { PENDING, VERIFIED, REJECTED }`.
- `Commission` Prisma model exists (`id, name, type, percentage?, fixedAmount?, isActive, timestamps`) — **no service/repository/controller/routes exist yet**.
- `AuditLog` Prisma model exists (`id, userId?(FK→User), action, entity, entityId?, oldData?(Json), newData?(Json), ipAddress?, userAgent?, createdAt`) — **no read/create service/routes exist yet**.
- `RefreshSession` Prisma model exists with `revokedAt` and replacement chain — individual logout revokes a token hash; bulk revoke-all endpoints are missing.
- `Notification` Prisma model exists with `NotificationType { BOOKING, STORAGE, LOT, MARKETPLACE, ORDER, PAYMENT, TRANSPORT, IOT, DISPUTE, SYSTEM }`. No per-user preference model exists.
- Password policy: `bcryptjs` 12 rounds, schema min 8 chars (existing auth schema: `password: z.string().min(8).max(128)`). This policy is reused exactly.
- RBAC: `authMiddleware` verifies JWT and sets `req.user = { userId, role }`; `requireRole(...allowedRoles)` middleware gates routes. Used consistently: `/api/v1/admin` router applies `authMiddleware + requireRole("ADMIN")`.
- `/health` endpoint exists (only DB up/down). No detailed subsystem health endpoint.
- Redis config file (`config/redis.ts`) is currently `export {}` (Redis package `ioredis` is installed but the client initialization is empty/placeholder). Any cache-clear action must safely detect initialization.
- Market prices module: `MarketPrice` Prisma model with a `source` string field. Routes/service exist to list market prices. No configuration model or sync/config endpoint yet.
- Existing `UserRepository.listUsers()` already supports `page`, `pageSize`, `role`, `status`, `verificationStatus`, `search`. The current Users page does not wire these up. The pagination + total counts exist. Great.
- `api/src/routes/index.ts` is currently empty (routes are registered directly in `app.ts`).
- Logo audit: CropNest brand is dark green (#0F5132 family) + olive mid green + cream/nest neutrals with a leaf-in-nest icon. Current CSS `--primary:#1d4ed8` (blue) is kept for info/links; a new green palette is added as semantic tokens (--brand-green-50..700) for brand surfaces, dashboard cards, success tones.

## Functional Requirements

### Settings Page (`/admin/settings`)

- **FR-1.1 Profile & Account card**: displays admin name, email, phone, role, account status, last login, account created date. Supports inline edit of name/email/phone (backend validates uniqueness) and Save Changes. Never renders password, hash, access tokens, or refresh tokens.
- **FR-1.2 Change Password form**: Current password → New password (min 8, existing policy) → Confirm new password. Server-side verifies current hash before updating.
- **FR-1.3 Revoke All Sessions (for the current admin)**: Confirmation modal. Backend revokes every non-revoked `RefreshSession` row for the current admin. Then clears local session and redirects to `/login` with a success toast.
- **FR-2 Market Price Configuration tab**: shows currently configured source ("Local/Data Store" if no external provider), refresh interval, last successful sync timestamp, last sync status, enabled toggle, "Sync Now" (confirmation) and Save. All buttons call real endpoints.
- **FR-3 Commission & Platform Fees tab**: reads and updates the existing `Commission` Prisma model rows (Buyer fee, Farmer commission, Marketplace commission, Transport fee, Storage fee, Default transaction fee). Decimal-safe (Prisma Decimal type / backend Zod `z.coerce.number().min(0).max(100)` for percentages, `min(0)` for fixed). No negatives. A production-warning banner displays before saving. Fee-enabled toggles.
- **FR-4 Storage & Hub Configuration tab**: exposes platform-level storage discovery defaults, default hub selection rules, and global operational settings via a new `PlatformSetting` key/value model. `/admin/facilities` still manages individual facilities.
- **FR-5 Notification Preferences tab**: Email / SMS / Push channels and 8 categories (New Orders, New Bookings, Payments, Disputes, Transport, IoT Alerts, System Alerts, Security Alerts) rendered as toggles. Persisted per user. Channels that have no configured provider show as disabled with a "Not Configured" badge. Push/SMS explicitly "Not Configured" since no delivery infra.
- **FR-6 Advanced Settings section**: System Health panel (operational/degraded/unavailable/not-configured status indicators for API, Database, Redis, Notification subsystem, Analytics, Market Prices, IoT). If Redis client isn't initialized, show "Not Configured" rather than pretending.
- **FR-7 Clear Cache button**: Only enabled if Redis client is actually initialized. Confirmation modal with "This may temporarily increase database/API load." Performs a real cache flush of app-owned keys.
- **FR-8 Sync Market Prices**: button that invokes real market price recompute/sync service (local-only per non-goal). Confirmation for externally affecting actions.
- **FR-9 Reset Platform Settings to Defaults**: confirmation → preview list of changed keys → backend validates → save → audit log. Never touches business data (orders/payments/bookings/users records not deleted).

### Users Page (`/admin/users`)

- **FR-10 Users table**: Columns = User (avatar, name, email), Role, Status, Verification, Created, Last Activity, Actions. Search input (debounced) wires to the existing `search` param. Role filter, Status filter, Verification filter, Sort, Pagination controls (page size + next/prev). All backed by the existing listUsers query params.
- **FR-11 Skeleton / Empty / Error states** consistent with dashboard patterns.
- **FR-12 Actions dropdown per row**: View, Edit (name/contact), Suspend/Ban, Restore, Change Role, View Activity. Each action is authorized at backend.
- **FR-13 Ban/Suspend confirmation modal**: Required reason dropdown (Policy violation, Fraud/suspicious, Repeated disputes, Misuse, Security concern, Other) + if "Other" a free-text custom reason textarea required. Shows User, Role, Current Status, Action, Reason. "Confirm Ban" is danger-styled only. Backend endpoint validates reason, updates `User.status = SUSPENDED`, writes an AuditLog row with `action='USER_BANNED'`, reason in metadata.
- **FR-14 Restore Access confirmation**: If user is SUSPENDED or INACTIVE, show Restore. Optional reason recorded. Updates status, writes AuditLog.
- **FR-15 Change Role**: Dropdown limited to the existing `UserRole` enum values. Confirmation → backend validates → updates `User.role` → audit log.
- **FR-16 User Detail Drawer (or page)**: sections = Profile, Account, Verification, Activity, Orders, Bookings, Payments, Disputes, Administrative Actions. Only shows data that exists in backend relations; no fabricated rows. Each section uses real APIs or explicitly states "No data".

### Audit Logs Page (`/admin/audit-logs`)

- **FR-17 Audit list/search/filter/pagination**: Table with Actor, Action, Entity/Target, Timestamp, IP Address, Reason/metadata. Filters = action type, actor ID, date range. Detail row expansion shows safe metadata.
- **FR-18 Audit creation middleware/service integration**: Every sensitive admin action (FR-1.2/1.3/3/4/5/7/8/9/13/14/15) records an AuditLog row. IP address and user agent come from `req.ip` and `req.headers['user-agent']` inside the controller layer. Passwords, hashes, tokens are never serialized into `oldData`/`newData` Json.

### Dashboard Improvements (`/admin/dashboard`)

- **FR-19 Platform Overview section**: Grid of StatCards for Total Users, Active Users (calculated as `lastLoginAt` within 30d if endpoint supports — otherwise only render what the analytics API exposes), Storage Facilities, Active Orders, Pending Payments, Open Disputes, Active Transport, IoT Alerts. Only render metrics backed by the real `/analytics/platform` API. Any new metric required in the backend extends PlatformAnalyticsDto with the same endpoint.
- **FR-20 Operational Activity** and **Alerts** and **Quick Actions** sections added below the stat grid. Layout uses panel cards.

### Design System & Global UI

- **FR-21 Shared component layer (reused, not duplicated)**: AdminCard, StatCard, DataTable, FilterBar, SearchInput, StatusBadge, ConfirmDialog, DangerConfirmDialog, FormField, Toggle, Tabs, EmptyState, ErrorState, LoadingSkeleton, PageHeader, DetailDrawer, Toast/Alert. Prefer composing these into every new page. Do not duplicate button/form CSS per page.
- **FR-22 Color palette alignment with CropNest logo**: Add semantic CSS vars (`--brand-green-600`, `--brand-green-700`, `--brand-green-soft`, `--nest-cream`, `--earth-ink`) for headers/branded surfaces. Keep `--primary` (blue) for links/info states. Apply brand green to sidebar brand tile and dashboard stat accents.
- **FR-23 Responsive breakpoints**: desktop (>1024), laptop/tablet (768–1024), mobile (<768). Sidebar collapses into a horizontal scroll grid (existing behavior preserved and refined). Tables become horizontally scrollable with sticky header columns.

### Authorization & RBAC

- **FR-24 Backend-only authorization boundary**: Every sensitive mutation endpoint applies **both** `authMiddleware` and a role/permission check at the service layer. React hiding is a UX convenience, not a security control. Sensitive actions (platform fee changes, role changes, bans, setting changes, session revokes, audit reads) are guarded by requireRole("ADMIN") and a service-layer check `ensureAdminOrThrow()`.
- **FR-25 Audit Logs read access**: ADMIN-only. Users (even ADMIN) cannot see the audit logs of other actors via any endpoint unless they are ADMIN.

### Validation, UX states & Testing

- **FR-26 Every API action on the frontend**: Loading state, success toast, error toast, disabled submit while loading.
- **FR-27 Forms**: inline field errors, required labels, accessible labels/aria, confirmation dialogs before destructive actions.
- **FR-28 No use of browser `alert()`**. Use the existing `@scs/ui` Modal or a custom lightweight dialog component.
- **FR-29 Tests**: Minimum 15 tests covering: (1) admin reads settings, (2) non-admin cannot modify settings, (3) admin updates allowed config, (4) invalid config rejected, (5) user ban requires reason, (6) ban persists, (7) direct API call without admin role rejected, (8) restore works, (9) audit log created, (10) password change with existing policy, (11) revoke sessions invalidates DB rows, (12) clear cache calls real Redis (or skipped if not configured — marked as skipped with valid reason), (13) settings reset only touches config rows, (14) existing admin routes unchanged tests still pass, (15) existing auth/RBAC tests remain green.

## Non-Functional Requirements

- **NFR-1 Backend-first correctness**: No new frontend control exists without a corresponding route + controller + validation + service + persistence or subsystem call. Evidence: backend source file existence + test file existence + passed test evidence.
- **NFR-2 Database safety**: All schema changes use Prisma migrations. No destructive changes to business tables. Prisma validation passes (`npx prisma validate`).
- **NFR-3 TypeScript typecheck passes** for both `apps/api` and `apps/web-admin`.
- **NFR-4 ESLint passes** (no new warnings introduced, or explicitly justified).
- **NFR-5 No secrets exposure**: source files (`.ts`, `.tsx`, `.prisma`, `.env.example`) never contain real credential values. Audit logs never serialize passwords, hashes, tokens, or secrets.
- **NFR-6 Performance**: List endpoints (users, audit logs) return paginated results; no unbounded table scans on the HTTP path.
- **NFR-7 Accessibility**: Focus states visible. Tabs/modals keyboard navigable (Esc closes). Tables with `<th>` + scope. Icons accompanied by visible or aria labels.
- **NFR-8 Responsive rendering**: No horizontal scrollbar on viewport >= 768px except intentional table scroll containers. No layout shifts above 1024px.
- **NFR-9 Design coherence**: Every new page uses the shared admin component layer. Visual style consistent across dashboard/users/settings/audit/health pages. Original blue accent is preserved for links/info.

## Constraints

- **Technical**: Monorepo. Backend: Express + Prisma PostgreSQL + Zod + ioredis (installed but empty client). Frontend: Vite + React 18 + React Router + React Query + Axios + plain CSS admin.css. Shared packages: `@scs/shared-types`, `@scs/validation`, `@scs/config`, `@scs/ui`. Cannot add a new UI framework.
- **Business**: Do not weaken the existing authentication requirements. Do not alter financial calculations in orders/payments. Do not invent data; empty states are acceptable.
- **Dependencies**: Must reuse existing `authMiddleware` + `requireRole`, existing `Commission` and `AuditLog` Prisma models, existing `RefreshSession` revoke logic, existing user list filters. New DB models only for missing pieces: `PlatformSetting`, `NotificationPreference`.

## Assumptions

1. ADMIN role already exists per Prisma enum and is the administrative role used. There is currently no sub-role (Viewer/Support/Super Admin) model in the enum; we introduce a soft permission system via `PlatformSetting` scopes only for future extensibility, **but** every mutation requires role="ADMIN" at the middleware layer. A secondary granular "super_admin_flag" is stored in `PlatformSetting` if necessary, but not exposed to non-ADMIN roles.
2. Redis: Since `config/redis.ts` is empty, we attempt a safe lazy-init pattern; any button requiring cache-clear only enables if the client can return a PONG. Otherwise button remains disabled with a "Redis not configured" tooltip.
3. External market-price provider does not exist. "Sync Now" re-triggers any existing local market price refresh within `market-price.service.ts`.
4. Notification preferences are per-user. Since no delivery engine is wired beyond the Notification table creation, the preferences control only what gets persisted to the Notification table for that user (or silenced rows are skipped at notification-dispatch time if such dispatcher exists).
5. The user's provided logo image path will be referenced in the sidebar brand tile if it can be served, otherwise keep an inline SVG/nest-leaf glyph tinted to the brand green palette for consistency.

## Acceptance Criteria

### AC-1: Settings page replaces the placeholder at `/admin/settings` with tabs and real working controls

- **Type**: `rule`
- **Given**: An authenticated ADMIN session in the web-admin.
- **When**: Navigating to `/admin/settings`.
- **Then**: A tabbed Settings layout renders with tabs: Profile, Market Prices, Fees, Storage & Hub, Notifications, Advanced. Each tab contains the sections from FR-1..FR-9. Every Save/Submit/Sync/Clear/Reset button calls a real backend endpoint and shows loading/success/error states.
- **Pass Condition**: React Router renders the Settings page (not PlaceholderPage), DevTools network shows backend calls for each save action, responses return 200/400 with proper JSON envelopes, and no control calls a function that throws "not implemented".
- **Evidence**: File diff of `App.tsx` route + existence of Settings components + backend routes registration in `app.ts` + passed test output.

### AC-2: Change Password enforces the existing 8-char minimum + current-password verification

- **Type**: `rule`
- **Given**: ADMIN session.
- **When**: Submitting change password with (a) wrong current password, (b) new password < 8 chars, (c) confirm mismatch, (d) correct submission.
- **Then**: Cases a/b/c return validation errors (400 / inline field errors). Case d updates the passwordHash, creates an AuditLog `action=PASSWORD_CHANGED`, clears other refresh sessions for the admin per config or leaves current according to endpoint contract, and shows success toast.
- **Pass Condition**: Tests verifying a,b,c fail and d succeeds with bcrypt hash actually different in DB + audit row present.
- **Evidence**: Jest test file `tests/settings.security.test.ts` or equivalent passing output.

### AC-3: Revoke All Sessions server-side invalidates and redirects to login

- **Type**: `rule`
- **Given**: Admin account with multiple RefreshSession rows in DB.
- **When**: Clicking "Revoke All Sessions" and confirming.
- **Then**: Every non-revoked RefreshSession for that admin gets `revokedAt` set. Local session clears. App navigates to `/login`. Success toast is visible. Attempting refresh with a revoked token now returns 401 INVALID_REFRESH_TOKEN.
- **Pass Condition**: Integration test proves all rows updated, endpoint returns 200, subsequent refresh call rejected.
- **Evidence**: `tests/security.integration.test.ts` additions.

### AC-4: Ban User requires a reason, persists, and audit logged

- **Type**: `rule`
- **Given**: ADMIN viewing `/admin/users` and a target non-admin user row.
- **When**: Clicking Ban → selecting reason → confirming. Or selecting "Other" with empty custom reason.
- **Then**: Without a reason, Confirm button is disabled / backend returns 400 VALIDATION. With a valid reason, target user's `status` becomes SUSPENDED, an AuditLog `action=USER_BANNED` row is created with the reason, and the Users table row updates immediately. Subsequent login attempt by the target throws ACCOUNT_SUSPENDED.
- **Pass Condition**: Unit test verifies 400 without reason; integration test verifies suspension + audit + login rejection.
- **Evidence**: Jest test output for users module.

### AC-5: Restore Access re-activates a suspended user (audited)

- **Type**: `rule`
- **Given**: A suspended user and ADMIN session.
- **When**: Restore Access action confirmed.
- **Then**: User.status → ACTIVE (or prior non-suspended state per semantics implemented), AuditLog with `USER_RESTORED` created. Login now succeeds.
- **Pass Condition**: Before/after Prisma queries prove status change + audit row + login success.
- **Evidence**: Jest tests for restore endpoint.

### AC-6: Commission updates are validated, persisted, range-checked, and audited

- **Type**: `rule`
- **Given**: ADMIN submitting a commission update form with percentage 120 or -2.
- **When**: Submitting.
- **Then**: Rejected with 400 VALIDATION + range error. Valid percentage (e.g. 2.5) → updates existing Commission row → AuditLog row with action=FEE_CHANGED capturing old/new values (without secrets).
- **Pass Condition**: Zod schema rejects out-of-range. Endpoint accepts valid. Audit contains diff.
- **Evidence**: Commission test file passing.

### AC-7: Authorization boundary: non-ADMIN cannot call new admin endpoints

- **Type**: `rule`
- **Given**: Valid JWT for role=FARMER.
- **When**: Direct HTTP calls to POST /admin/settings/commission, PATCH /admin/users/:id/status, POST /admin/users/:id/ban, GET /admin/audit-logs, etc.
- **Then**: All return 403 FORBIDDEN. No AuditLog for mutation is created because middleware rejects before service runs.
- **Evidence**: `rbac.middleware.test.ts` additions or a dedicated authorization test file.

### AC-8: Audit Logs page (`/admin/audit-logs`) exists, searches, filters, and shows admin actions

- **Type**: `rule`
- **Given**: ADMIN session.
- **When**: Visiting `/admin/audit-logs` and filtering/searching/paginating.
- **Then**: Route registered, table renders results. Search matches action/entity/actor. Date range filters work. Pagination uses page/pageSize API parameters. Each row corresponds to a real AuditLog row.
- **Pass Condition**: New route in App.tsx + backend audit route returns paginated list matching the query params + frontend table binds correctly.
- **Evidence**: Source files + typecheck pass + UI test renders without errors.

### AC-9: System Health shows accurate status without exposing internals

- **Type**: `rule`
- **Given**: ADMIN session, and different subsystem states (DB down, Redis uninitialized, market price service returns empty).
- **When**: Loading System Health panel.
- **Then**: Status indicators Operational / Degraded / Unavailable / Not Configured. No stack traces, no env vars, no connection strings exposed. Redis label = Not Configured if the client cannot PONG.
- **Pass Condition**: Health endpoint response contains only status strings for each subsystem. UI renders indicators per status.
- **Evidence**: Tests for health controller with mocked DB/Redis.

### AC-10: Reset to Defaults only modifies PlatformSetting rows

- **Type**: `rule`
- **Given**: PlatformSetting rows with non-default values.
- **When**: Trigger Reset to Defaults with confirmation.
- **Then**: Only `PlatformSetting` rows are reset to defaults; Users, Orders, Payments, Bookings, Facilities, Notifications tables counts remain identical (no deletions, no truncations). AuditLog created with SETTINGS_RESET action. Preview shown before confirm matches what changed.
- **Pass Condition**: Before/after Prisma counts of business tables unchanged; PlatformSetting rows now equal defaults; audit row exists.
- **Evidence**: Integration test with counts.

### AC-11: Users table filters/pagination/search/sort actually apply backend parameters

- **Type**: `rule`
- **Given**: Users dataset with mixed roles/statuses.
- **When**: Typing a name in search, selecting Role=FARMER filter, clicking page 2, changing page size to 50.
- **Then**: Network requests to `/users?search=X&role=FARMER&page=2&pageSize=50` are sent. Results update per the response (server-side).
- **Pass Condition**: Component test or integration test proves query params match user actions and UI updates.
- **Evidence**: Users page code + test.

### AC-12: Design system coherence — brand palette aligned with CropNest logo

- **Type**: `rubric`
- **Dimension**: Visual coherence and brand alignment
- **Scale**: 1-5
- **Anchors**: 1 = looks like different apps per page / no brand palette / blue everywhere clashes with green logo. 3 = usable but inconsistent — some pages reuse components, some duplicate CSS. Brand greens applied to Sidebar brand tile and one accent only. 5 = every page composes the shared component layer, consistent spacing/typography/cards, brand green/nest palette used deliberately for sidebar, stat card accents, badges; blue preserved for links & info states; neutral/nest-cream backgrounds give premium SaaS feel. No duplicated CSS styles across pages.
- **Pass Threshold**: >= 4
- **Evidence**: Screenshots of sidebar, dashboard, users, settings pages + code review of component reuse.

### AC-13: Responsive behavior across breakpoints (desktop / tablet / mobile)

- **Type**: `rubric`
- **Dimension**: Responsive layout fidelity
- **Scale**: 1-5
- **Anchors**: 1 = horizontal scroll on tablet, tables overflow, sidebar overlaps content. 3 = desktop works, tablet usable with minor overlaps, mobile poor. 5 = Sidebar collapses cleanly at ≤900px per existing media queries (refined). Tables horizontal scrollable with sticky first column at ≤768px; forms stack on mobile; tabs wrap; modals occupy most of viewport on mobile but remain usable. Focus and tap targets ≥40px.
- **Pass Threshold**: >= 4
- **Evidence**: Visual verification / screenshots or playwright style resize tests.

### AC-14: Backend-first compliance — no fake frontend buttons

- **Type**: `rubric`
- **Dimension**: Real vs mocked backend coverage of new UI controls
- **Scale**: 1-5
- **Anchors**: 1 = 50%+ buttons just console.log or show alert(). 3 = majority backed by real endpoints, but 2-3 are UI-only placeholders. 5 = Every Save/Submit/Confirm/Revoke/Ban/Restore/Sync/Clear/Reset button calls a real route. Every route has tests. Every test passes or is legitimately skipped with documented reason (Redis/SMS/Push truly not configured).
- **Pass Threshold**: 5
- **Evidence**: Audit of each new button source → backend route → passing/skipped test.

### AC-15: TypeScript and lint green on both apps

- **Type**: `rule`
- **Given**: Clean checkout + install.
- **When**: Running `pnpm --filter @scs/api typecheck`, `pnpm --filter @scs/web-admin typecheck`, lint commands, `prisma validate`.
- **Then**: All exit 0.
- **Pass Condition**: Exit codes 0, output contains no new errors.
- **Evidence**: Terminal output captured in Completion Evidence of tasks.

### AC-16: All existing auth/RBAC tests continue passing

- **Type**: `rule`
- **Given**: Final implementation.
- **When**: `pnpm --filter @scs/api test` or equivalent.
- **Then**: Pre-existing tests in `tests/rbac.middleware.test.ts`, `tests/auth.middleware.test.ts`, `tests/security.integration.test.ts` still pass (no regressions).
- **Pass Condition**: Total passed >= prior count.
- **Evidence**: Jest summary output.

### AC-17: Minimum 15 new tests covering the required checklist

- **Type**: `rule`
- **Given**: Final test suite.
- **When**: Running the suite and counting tests specifically added for FR-29 checklist items 1–15.
- **Then**: Count >= 15. Each checklist item has at least one corresponding test (or justified skip due to environment).
- **Pass Condition**: Count in terminal output + manual mapping of each checklist item to test id.
- **Evidence**: Test listing / test names summary.

### AC-18: Passwords/tokens/hashes never leaked to AuditLog or responses

- **Type**: `rule`
- **Given**: Any mutation endpoint that emits `newData`/`oldData` in AuditLog.
- **When**: Manually inspecting rows in tests.
- **Then**: `passwordHash`, `accessToken`, `refreshToken`, `jti`, `JWT_SECRET`, keys that contain any substring of the user's current password never appear.
- **Pass Condition**: Negative unit tests that assert absence in the serialized json.
- **Evidence**: Test assertions.

## Open Questions

- [ ] The user mentioned a logo image. The sidebar brand tile currently shows letter "S". Should the logo image be copied to `apps/web-admin/public/logo.svg` (or similar) so it renders in the topbar and sidebar brand? Assumption = yes if a web-serveable path exists; otherwise keep the leaf-nest glyph.
- [ ] Redis is installed but `config/redis.ts` is empty. Should we wire a real lazy-init singleton, or leave it stubbed with "Not Configured"? Assumption = safe lazy-init with automatic "Not Configured" fallback if env is missing.
- [ ] Platform sub-roles (Viewer / Support / Super Admin): The enum only has ADMIN/FARMER/BUYER/etc. Is introducing a sub-role flag in PlatformSetting acceptable, or should all ADMINs be fully privileged? Assumption = all ADMINs fully privileged for this iteration; sub-roles deferred unless explicitly requested.
