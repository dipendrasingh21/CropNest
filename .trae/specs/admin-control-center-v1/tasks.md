# CropNest Admin Control Center — Implementation Plan

## Task 1: Prisma schema — add missing models (PlatformSetting, NotificationPreference) + migration

- **Status**: `pending`
- **Priority**: high
- **Depends On**: None
- **Description**:
  - Extend `apps/api/prisma/schema.prisma` with:
    - `PlatformSetting` model: `id(cuid PK), key(unique), value(Json?), dataType(String), isPublic(Boolean), createdAt, updatedAt`. Keys pre-seeded like `market_price.source`, `market_price.refresh_interval_min`, `market_price.last_sync_at`, `market_price.last_sync_status`, `storage.default_discovery_mode`, `storage.default_hub_selection_rule`, `storage.operational_mode`, `fees.enabled`, `cache.last_clear_at`, `system.health_snapshot`, `roles.super_admin_ids`, `notification.smtp_configured`, `notification.sms_configured`, `notification.push_configured`, `brand.theme_mode`.
    - `NotificationPreference` model: `id(cuid PK), userId(FK User UNIQUE per category — unique compound [userId, category, channel]), category(String), channel(Enum: EMAIL/SMS/PUSH), enabled(Boolean default true), createdAt, updatedAt`. Relation to User FK cascade.
  - Run `prisma migrate dev` to create the migration.
  - Reuse existing `Commission`, `AuditLog`, `RefreshSession`, `MarketPrice`, `User` models — do not duplicate.
- **Acceptance Criteria Addressed**: AC-10, AC-2 (DB layer), AC-5, AC-6
- **Test Requirements**:
  - `rule` TR-1.1: `npx prisma validate` exits 0 and schema contains both new models. Evidence: CLI output.
  - `rule` TR-1.2: `prisma migrate dev` creates a migration without data loss. Existing `Commission`, `AuditLog`, `User`, `RefreshSession` tables untouched. Evidence: migration SQL reviewed + Prisma output.
- **Notes**: Ensure PlatformSetting.value uses Json? so we can store booleans, numbers, strings uniformly.

## Task 2: Add shared types (@scs/shared-types) and validation schemas (@scs/validation)

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 1
- **Description**:
  - In `packages/shared-types/src/`: add `platform-settings.ts`, `notification-preference.ts`, `audit-log.ts`, `user-admin.ts`. Expose DTOs: `PlatformSettingDto`, `NotificationPreferenceDto`, `UserBanRequest`, `UserRestoreRequest`, `UserRoleChangeRequest`, `AuditLogDto`, `AuditLogListParams`, `ChangePasswordRequest`, `RevokeSessionsRequest`, `CommissionUpdateRequest`, `CommissionDto`, `SystemHealthDto`, `ResetSettingsDto`.
  - In `packages/validation/src/`: add `platform-settings.schema.ts`, `audit-log.schema.ts`, `user-admin.schema.ts`, `commission.schema.ts`. Validate: percentages 0-100, fixedAmounts >= 0, ban reason required, password min 8 chars, search max 255 chars, pagination pageSize <=100.
  - Update `packages/validation/src/index.ts` and `packages/shared-types/src/index.ts` exports.
- **Acceptance Criteria Addressed**: AC-2, AC-4, AC-5, AC-6, AC-8
- **Test Requirements**:
  - `rule` TR-2.1: Zod schemas reject a percentage of 120 or -2, accept 0 and 100. Evidence: unit test output.
  - `rule` TR-2.2: UserBan schema rejects when reason is undefined or "Other"+empty customReason. Evidence: unit test.
  - `rule` TR-2.3: ChangePassword schema rejects length<8 and mismatched confirm. Evidence: unit test.
- **Notes**: Keep enums in shared types aligned exactly with Prisma enums (no duplicates).

## Task 3: Backend repositories + Redis lazy init

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 1, 2
- **Description**:
  - Create `platform-setting.repository.ts` with: `get(key)`, `set(key, value, dataType)`, `bulkSet([])`, `listPublic()`, `resetToDefaults(defaultsMap)` — only touches PlatformSetting rows.
  - Create `commission.repository.ts` with: `list()`, `updateManyByNameOrType(records[])` — reuse existing Commission model.
  - Create `notification-preference.repository.ts` with: `getForUser(userId)`, `upsert(userId, category, channel, enabled)`.
  - Create `audit-log.repository.ts` with: `create(partial)`, `list(params: AuditLogListParams, pagination)` — ensures oldData/newData never includes passwordHash/token fields even if caller passes them (sanitization layer).
  - Implement `revokeAllUserSessions(userId, exceptSessionId?)` in a new `refresh-session.repository.ts` (or extend existing one if `apps/api/src/modules/auth/refresh-session.repository.ts` exists — check first).
  - Wire Redis safe lazy init in `apps/api/src/config/redis.ts`: if REDIS_URL env var exists, create singleton client with `ping()` test; else export { redis: null, isConfigured: false }. Methods like clearAppCache gracefully skip when null.
- **Acceptance Criteria Addressed**: AC-3, AC-8, AC-9, AC-10
- **Test Requirements**:
  - `rule` TR-3.1: `audit-log.repository.create` strips `passwordHash` from oldData/newData when passed. Evidence: unit test passing a shape that contains passwordHash and asserting absence in returned saved shape.
  - `rule` TR-3.2: Redis clearAppCache returns { performed: false, reason: "NOT_CONFIGURED" } when no URL. Returns performed true if client available. Evidence: unit test with mocking.
  - `rule` TR-3.3: platform-setting.repository.resetToDefaults only deletes/resets rows in PlatformSetting; counts of User/Order/Payment tables remain same before/after. Evidence: integration test with Prisma transaction rollback.

## Task 4: Backend services layer — new admin services

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 3
- **Description**:
  - Create `admin-settings.service.ts`:
    - `getProfile(userId)` — returns safe admin user fields (no hash).
    - `updateProfile(userId, patch)` — name/email/phone with uniqueness checks; write audit.
    - `changePassword(userId, currentPw, newPw)` — verifies current bcrypt hash, hashes new, invalidates other sessions configurable, writes audit.
    - `revokeAllSessions(actorUserId, forUserId)` — only ADMIN; forUserId must === actorUserId unless super-admin flag set; writes audit.
    - `getMarketPriceConfig()`, `updateMarketPriceConfig(partial)`, `triggerMarketPriceSync(actorId)` — calls existing `market-price.service.ts` sync method if available, else updates last_sync status.
    - `getCommissionConfig()`, `updateCommissionConfig(updates[], actorId)` — validates ranges, updates Commission rows, writes FEE_CHANGED audit with before/after diffs stripped of sensitive fields.
    - `getStorageHubConfig()`, `updateStorageHubConfig(partial)` — uses PlatformSetting storage.* keys.
    - `getNotificationPreferences(userId)`, `updateNotificationPreferences(userId, preferences[])` — per-user upserts; channels marked Not Configured are returned with a { configured: false } flag.
    - `getSystemHealth()` — queries: DB (`SELECT 1`), Redis (ping or null→not configured), Notification (check setting keys), Analytics (exists endpoint health or "Operational"), Market Price (last_sync_status), IoT (count devices with `lastSeenAt>now-1h` and "Operational" if >0).
    - `clearAppCache(actorId)` → calls Redis clear; audits.
    - `resetPlatformSettingsToDefaults(actorId)` → previews change map (returned first), then after confirm endpoint persists reset and audits SETTINGS_RESET.
  - Create `admin-users.service.ts`:
    - `banUser(targetId, reason, actorId)` → sets User.status = SUSPENDED; validates reason required; writes USER_BANNED audit with reason in metadata.
    - `restoreUser(targetId, reason, actorId)` → sets status = ACTIVE if currently SUSPENDED/INACTIVE; writes USER_RESTORED audit.
    - `changeUserRole(targetId, newRole, actorId)` → validates enum; writes USER_ROLE_CHANGED audit with old/new.
    - `getUserForAdminDetail(targetId)` → returns user + count of orders, bookings, payments, disputes (aggregated safe relations).
  - Create `audit-log.service.ts`: `list(params, pagination)` — ADMIN only.
  - Important service-layer auth: every sensitive mutation in these services calls `ensureAdminOrThrow(actorRole)` and the routes also require `authMiddleware + requireRole("ADMIN")`.
- **Acceptance Criteria Addressed**: AC-2, AC-3, AC-4, AC-5, AC-6, AC-9, AC-10
- **Test Requirements**:
  - `rule` TR-4.1: `changePassword` throws when currentPw does not match existing hash; succeeds when matches and DB row hash changes. Evidence: integration test.
  - `rule` TR-4.2: `banUser` rejects when reason is missing or Other+empty. Evidence: unit test.
  - `rule` TR-4.3: `updateCommissionConfig` rejects percentage 120. Accepts 2.5 and rows updated in DB. Audit contains old/new percentage values but not passwords or tokens. Evidence: integration test.
  - `rule` TR-4.4: `resetPlatformSettingsToDefaults` leaves User/Order/Payment/StorageBooking row counts unchanged. Evidence: integration test.
  - `rule` TR-4.5: `changeUserRole(targetId, role, actorId)` where actor.role=BUYER throws FORBIDDEN inside service. Evidence: unit test.

## Task 5: Backend controllers + routes + app.ts wiring

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 4
- **Description**:
  - Create `admin-settings.controller.ts` with endpoints returning sendSuccess envelope.
  - Create `admin-users-moderation.controller.ts` for ban/restore/role/detail.
  - Create `audit-log.controller.ts`.
  - Add all new routes to `admin.routes.ts` inside the existing `adminRouter.use(authMiddleware, requireRole("ADMIN"))` block. New endpoints:
    - `GET /admin/settings/profile`
    - `PATCH /admin/settings/profile`
    - `POST /admin/settings/change-password`
    - `POST /admin/settings/revoke-sessions`
    - `GET /admin/settings/market-price`
    - `PATCH /admin/settings/market-price`
    - `POST /admin/settings/market-price/sync`
    - `GET /admin/settings/commission`
    - `PATCH /admin/settings/commission`
    - `GET /admin/settings/storage-hub`
    - `PATCH /admin/settings/storage-hub`
    - `GET /admin/settings/notification-preferences`
    - `PATCH /admin/settings/notification-preferences`
    - `GET /admin/settings/system-health`
    - `POST /admin/settings/clear-cache`
    - `POST /admin/settings/reset-preview` (non-mutating returns preview diff)
    - `POST /admin/settings/reset-confirm` (mutates + audits)
    - `PATCH /admin/users/:userId/ban`
    - `PATCH /admin/users/:userId/restore`
    - `PATCH /admin/users/:userId/role`
    - `GET /admin/users/:userId/detail`
    - `GET /admin/audit-logs`
  - Also add a non-admin protected profile update (optional for users to self update) only if contract is clean — keep ADMIN routes under /admin and extend usersRouter if needed for `self update profile`/`self change password`.
  - Ensure each controller attaches `ipAddress = req.ip`, `userAgent = req.headers['user-agent']` when calling audit creation.
  - Validate with `validateBody/validateQuery/validateParams` using the schemas from Task 2.
- **Acceptance Criteria Addressed**: AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10
- **Test Requirements**:
  - `rule` TR-5.1: POST `/admin/users/:userId/ban` with no body returns 400 (Zod validation) — no DB change. With valid body returns 200 and user.status=SUSPENDED. Evidence: integration test with supertest-like direct app() calls.
  - `rule` TR-5.2: GET `/admin/audit-logs` returns 403 for FARMER JWT, 200 for ADMIN. Evidence: RBAC test.
  - `rule` TR-5.3: POST `/admin/settings/change-password` with mismatching new==confirm returns 400. Correct call returns 200 and audit row PASSWORD_CHANGED exists. Evidence: integration test.

## Task 6: Web-admin API client — add all new endpoints to api/client.ts (or split into modules under api/)

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 5 (contracts known)
- **Description**:
  - Extend `apps/web-admin/src/api/client.ts` with axios wrappers for every new endpoint from Task 5. Keep consistent `requestApi<T>(method, url, body, params)` pattern.
  - Add: `updateAdminProfile`, `changeAdminPassword`, `revokeAllAdminSessions`, `getMarketPriceConfig`, `updateMarketPriceConfig`, `syncMarketPrices`, `getCommissionConfig`, `updateCommissionConfig`, `getStorageHubConfig`, `updateStorageHubConfig`, `getNotificationPreferences`, `updateNotificationPreferences`, `getSystemHealth`, `clearAppCache`, `resetSettingsPreview`, `resetSettingsConfirm`, `banUser`, `restoreUser`, `changeUserRole`, `getUserDetail`, `fetchAuditLogs`, plus a params-aware `fetchUsersFiltered(params)` replacing the current `fetchUsers()`.
- **Acceptance Criteria Addressed**: AC-1, AC-11
- **Test Requirements**:
  - `rule` TR-6.1: build + typecheck web-admin passes. `@typescript-eslint/no-unused-vars` clean. Evidence: tsc --noEmit output.
  - `rule` TR-6.2: `fetchUsersFiltered({search: "abc", role: "FARMER", page: 2, pageSize: 50})` produces URL with query string `?search=abc&role=FARMER&page=2&pageSize=50`. Evidence: unit test with axios mocked or intercepted.

## Task 7: Design System components + brand palette alignment (CropNest green)

- **Status**: `pending`
- **Priority**: high
- **Depends On**: None (can run parallel with tasks 3-5)
- **Description**:
  - In `apps/web-admin/src/components/`, create reusable components (each single file or subfolder). Do not duplicate the existing `@scs/ui` — either use it directly as a base or extend. Since `@scs/ui` components are very basic, prefer creating admin-specific wrappers in web-admin and composing them.
  - Components required:
    - `AdminCard.tsx` (Panel with header, actions slot, body padding).
    - `StatCard.tsx` (metric label/value + optional accent color + optional progress/footnote).
    - `DataTable.tsx` (sticky header, tbody scrollable optional, caption, skeleton overlay, empty/error slots, pagination footer).
    - `FilterBar.tsx` (search input + filter selectors + reset).
    - `SearchInput.tsx`.
    - `StatusBadge.tsx` (supports statuses: active/inactive/suspended/pending/verified/rejected/operational/degraded/unavailable/not_configured + colors mapped to brand palette).
    - `ConfirmDialog.tsx` (general Cancel / Confirm).
    - `DangerConfirmDialog.tsx` (Cancel / red Confirm Danger with reason textarea).
    - `FormField.tsx` (label, input wrapper, error, hint).
    - `Toggle.tsx` (switch input styled).
    - `Tabs.tsx` (horizontal tabs or left-side VerticalTabs for Settings).
    - `PageHeader.tsx` (title + subtitle + action buttons).
    - `DetailDrawer.tsx` (right-side slide-in drawer, overlays on mobile, close X, sections).
    - `Toast.tsx` + `ToastContext.tsx` (toast queue with success/error/info).
    - `LoadingSkeleton.tsx` (rows/cards skeleton shimmer).
  - Update `styles/admin.css`:
    - Add brand palette tokens: `--brand-green-50:#e8f7ef; --brand-green-100:#c8ebd6; --brand-green-300:#7bc89a; --brand-green-500:#2e8b57; --brand-green-600:#1f7a48; --brand-green-700:#0f5132; --brand-green-soft:#d1f1df; --nest-cream:#fafaf4; --earth-ink:#1c2b22;`.
    - Adjust sidebar background to gradient `--brand-green-700 → --earth-ink` for CropNest premium feel, or keep dark with green accent tile (sidebar-brand should be a nest leaf).
    - Keep `--primary:#1d4ed8` blue for info links.
    - Add CSS classes for tab nav, drawer backdrop, toasts, danger button, ghost button, toggles, responsive tables (`.data-table-wrap` with overflow x auto + `.sticky-first-col`).
  - Sidebar: Replace the "S" brand tile with an inline SVG nest-and-leaf icon tinted brand green and show "CropNest" as title (sub-label "Admin Console"). If the logo image at `/WhatsApp Image...` can be copied to `public/logo.png` and used — do so for the sign-in page brand header and sidebar.
- **Acceptance Criteria Addressed**: AC-12, AC-13
- **Test Requirements**:
  - `rule` TR-7.1: CSS variables and classes compile; no unused variables warnings in build. Evidence: `vite build` output.
  - `rubric` TR-7.2: Design-system coherence and brand alignment; scale 1–5; anchors per spec AC-12; threshold >=4; evidence = screenshots of sidebar/dashboard/users/settings and component reuse count.
  - `rubric` TR-7.3: Responsive fidelity; scale 1–5; anchors per spec AC-13; threshold >=4; evidence = 1024/768/425px viewport screenshot or test-simulated media.

## Task 8: Build the `/admin/settings` page (all tabs)

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 6, Task 7
- **Description**:
  - New `pages/settings/SettingsPage.tsx`. Uses VerticalTabs or Tabs from Task 7.
  - **Profile & Account tab**: `ProfileSection.tsx` — shows avatar/name/email/phone/role/status/lastLogin/created. Inline Edit Profile (opens edit fields with Cancel/Save). Change Password section with 3 inputs + form validation inline. "Revoke All Sessions" button with confirm dialog; on success → calls revoke endpoint → clears local session → redirects to login → shows success toast via navigate state.
  - **Market Price tab**: `MarketPriceConfigSection.tsx` — shows source type read-only ("Local/Data Store" unless backend later supports API), enabled toggle, refresh interval input, last sync timestamp, last sync status badge. Save Config button, Sync Now (confirm).
  - **Commission & Fees tab**: `CommissionSection.tsx` — rows: Buyer Fee, Farmer Commission, Marketplace Commission, Transport Fee, Storage Service Fee, Default Transaction Fee. Each row: type (% vs Fixed), value input, isActive toggle. Range validation inline. Top-level warning banner about production impact. Save Changes (confirm dialog previewing diff).
  - **Storage & Hub tab**: `StorageHubSection.tsx` — platform-level storage discovery mode select, default hub selection rules dropdowns, operational toggles.
  - **Notifications tab**: `NotificationPreferencesSection.tsx` — grid of categories × channels (Email / SMS / Push). SMS and Push cells render a toggle disabled with "Not Configured" badge (per non-goal). Email cells toggleable and persisted.
  - **Advanced tab**: `AdvancedSection.tsx` — SystemHealth sub-section (status badges grid), Clear Cache (disabled unless Redis configured, confirm), Reset to Defaults (2-step modal: preview of affected setting keys → confirm).
  - All sections wrap in AdminCard from design system; loading skeletons while fetching; error states with retry.
  - Use React Query (already installed) for data fetching + mutations with automatic loading/error/success states via queryClient + mutation cache invalidation.
- **Acceptance Criteria Addressed**: AC-1, AC-2, AC-3, AC-6, AC-9, AC-10
- **Test Requirements**:
  - `rule` TR-8.1: Settings route renders Tabs with all 6 tab labels visible on desktop. Profile tab displays user email without password/hash fields. Evidence: Vitest component test with React Testing Library.
  - `rule` TR-8.2: Commission "200" percentage shows inline validation error and Save is disabled. "2.5" submits and triggers success toast + invalidates commission query. Evidence: Vitest test with mocked API client.
  - `rubric` TR-8.3: Settings page visual quality (tab spacing, cards, hierarchy); scale 1–5 anchors: 1 = raw fields, 3 = functional but inconsistent, 5 = premium SaaS feel, excellent typography/spacing. Threshold >=4. Evidence = screenshot + reviewer judgment.

## Task 9: Redesign `/admin/users` page (filters, search, pagination, actions, ban modal, detail drawer)

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 6, Task 7
- **Description**:
  - Rewrite `pages/users/UserManagementPage.tsx`.
  - Uses `PageHeader`, `FilterBar` (Search, Role filter select, Status filter, Verification filter, PageSize), `DataTable` with skeleton and empty/error states.
  - Table columns: User (avatar + name + email/phone chip), Role (StatusBadge), Status (badge), Verification (badge), Created (formatted date), Last Activity (lastLoginAt relative), Actions.
  - Actions menu per row: View Details (opens DetailDrawer), Edit (inline basic fields for name/email/phone with simple save), Ban/Suspend, Restore, Change Role submenu, Copy ID.
  - Ban/Suspend: opens `DangerConfirmDialog` with reason select (6 options including Other) and customReason textarea when Other selected; Submit disabled until reason valid.
  - Restore Access: simple `ConfirmDialog` with optional reason comment.
  - Change Role: submenu lists the 6 UserRole values; confirm dialog shows old/new roles.
  - Detail drawer: UserDetailDrawer.tsx, tabs/sections = Profile, Account, Verification, Activity, Orders (count + recent 5), Bookings (count), Payments (count), Disputes (count), Administrative Actions (last 5 audit entries for user). Only renders data sections if the endpoint actually returned those sub-counts; otherwise shows "No activity available" EmptyState mini.
  - Pagination footer in DataTable: page size (20/50/100) + prev/next buttons + total + pages count info. React Query keeps pages cached.
  - URL query sync: filters and page/pageSize pushed to `useSearchParams` so back/forward nav works.
- **Acceptance Criteria Addressed**: AC-4, AC-5, AC-11, plus indirectly AC-7
- **Test Requirements**:
  - `rule` TR-9.1: User table renders loading skeleton, resolves to real rows, shows "No users" EmptyState when items empty. Evidence: Vitest.
  - `rule` TR-9.2: Clicking "Ban" → selecting "Policy violation" → Confirm dispatches banUser() mutation; afterwards row status shows SUSPENDED badge. Attempting ban with "Other" + empty textarea blocks confirm (disabled or red error). Evidence: Vitest with fireEvent.
  - `rule` TR-9.3: User typing search "ram" + 300ms debounce fires network request with ?search=ram. Selecting Role=FARMER adds role param. Page 2 click adds page=2. All combined correctly. Evidence: Vitest with mock timers and mocked fetchUsersFiltered.
  - `rubric` TR-9.4: Users table premium feel; scale 1–5 anchors: 1 = bare HTML table, 3 = functional but lacks visual hierarchy, 5 = polished cards badges filters actions dropdowns, responsive. Threshold >=4. Evidence = screenshot.

## Task 10: Create `/admin/audit-logs` page + route + list/filter/detail

- **Status**: `pending`
- **Priority**: medium
- **Depends On**: Task 6, Task 7
- **Description**:
  - Register route in App.tsx: `/admin/audit-logs` (AdminRoute wrapper).
  - Add to AdminLayout sidebar navigation with icon.
  - New `pages/audit-logs/AuditLogsPage.tsx`: FilterBar with search, action filter, actor filter, date range. DataTable columns: Timestamp, Actor, Action, Entity / Target, IP Address, Metadata (toggle-expand row for oldData/newData JSON view). Pagination footer.
  - Detail row expansion: renders sanitized JSON (never includes password/token fields — backend already strips so it can't show, but UI also redacts any keys matching patterns `password|token|secret|hash|jti` defensively).
- **Acceptance Criteria Addressed**: AC-8, AC-18
- **Test Requirements**:
  - `rule` TR-10.1: Route exists and renders. Evidence: React Router route + component test render.
  - `rule` TR-10.2: Audit row containing "passwordHash" in hypothetical JSON (even though backend should strip) — UI defensively redacts it. Evidence: Vitest test rendering a mocked row with that key present and asserting it's been masked.

## Task 11: Dashboard improvements (sections, StatCard grid, Alerts, Quick Actions)

- **Status**: `pending`
- **Priority**: medium
- **Depends On**: Task 7
- **Description**:
  - Refactor `pages/DashboardPage.tsx` (also rendered at /admin/analytics currently — keep it for both or point analytics to dedicated later; minimal change: keep same component registered for both paths for this iteration, but layout changes apply).
  - Use `PageHeader` with subtitle "Welcome to CropNest Admin Console".
  - **Platform Overview**: 2-row responsive grid of StatCards. Green accent tiles for the key success metrics; neutral for counts. If the real PlatformAnalyticsDto lacks "Active Users" (last30d login), either extend the backend endpoint to include it (`apps/api/src/modules/analytics/analytics.service.ts` — extend) or skip that tile and show only the existing metrics per non-goal of not inventing numbers.
  - **Operational Activity** panel: Show recent counts (pull from existing analytics). If no time-series data, show a gentle EmptyState: "Time-series operational activity is surfaced by the backend analytics module; enable when available."
  - **System Alerts** panel: Show if market-price last sync failed, IoT open alerts count, open disputes count, pending payments — with link chips to the relevant pages. Only show a count if the real API provides it.
  - **Quick Actions**: Card with 8 quick-link buttons (Manage Users, Review Disputes, View Orders, View Payments, Manage Facilities, Market Prices, Notifications, Settings) styled as secondary ghost buttons with icons, each linking via NavLink.
  - Improve the existing progress-wrap / metric-list visually with green palette accents.
- **Acceptance Criteria Addressed**: AC-19 (indirectly — dashboard layout enhanced)
- **Test Requirements**:
  - `rule` TR-11.1: Dashboard renders StatCard grid with >=8 cards (the ones supported by analytics API). Missing metrics omitted gracefully instead of hardcoded fake values. Evidence: Vitest render with mocked API.
  - `rubric` TR-11.2: Dashboard visual hierarchy; scale 1–5 anchors: 1 = stat cards only, 3 = sections exist but poorly spaced, 5 = SaaS-level hierarchy. Threshold >=4. Evidence = screenshot.

## Task 12: Toast provider / session expiry / UX states

- **Status**: `pending`
- **Priority**: medium
- **Depends On**: Task 7
- **Description**:
  - Add ToastProvider at the App level so any page can call `useToast().success("Saved")`.
  - When any API returns 401 UN_AUTHORIZED after refresh fails, the client already clears session. Ensure a logout toast appears ("Your session has expired. Please sign in again.") after redirect.
  - All buttons in new pages have loading disabled state during mutation.
  - All forms have inline error rendering using FormField.
- **Acceptance Criteria Addressed**: FR-26/27/28 (NFR-7/9)
- **Test Requirements**:
  - `rule` TR-12.1: Triggering a mutation while loading → button disabled attribute true. Evidence: Vitest test.
  - `rule` TR-12.2: Error toast appears when a mutation rejects. Evidence: Vitest with provider.

## Task 13: Security + RBAC automated tests (minimum 15 new tests checklist items 1-15)

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 5 (backend) + Task 6 (frontend API types for alignment)
- **Description**:
  - In `apps/api/tests/`, add new test files:
    - `admin.settings.security.test.ts` → Tests 1,2,3,4: (1) Admin reads settings 200, (2) Farmer JWT PATCH /admin/settings/commission → 403, (3) Admin updates fees 200, (4) invalid config like negative fee returns 400.
    - `admin.users.moderation.test.ts` → Tests 5,6,8: (5) Ban requires reason → 400 when missing, (6) Ban persisted via status + audit row, (8) Restore works and status flips to ACTIVE + audit.
    - `admin.authorization.test.ts` → Test 7: Direct API /admin/users/:id/ban with farmer token → 403.
    - `admin.audit.test.ts` → Test 9: After ban, audit log list contains USER_BANNED row.
    - `auth.change-password.test.ts` (or in existing auth tests) → Test 10: Password change respects 8-char, wrong current pw fails, valid changes hash.
    - `auth.revoke-sessions.test.ts` → Test 11: Revoke-all updates all RefreshSession rows for user; subsequent refresh rejected.
    - `admin.cache.test.ts` → Test 12: Clear cache calls real Redis flush (test double), or if Redis not initialized → properly skipped with reason recorded.
    - `admin.settings-reset.test.ts` → Test 13: Reset counts prove business tables untouched.
    - Plus ensure (14) existing admin routes unchanged tests run, and (15) existing auth/RBAC tests remain green.
  - Ensure each test maps exactly to the 15-item checklist in FR-29. Mark any skipped tests with a clear reason (e.g. Redis not configured).
- **Acceptance Criteria Addressed**: AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-10, AC-15, AC-16, AC-17
- **Test Requirements**:
  - `rule` TR-13.1: Count of NEW tests specifically targeting the 15 checklist >= 15. Evidence: Jest `--listTests` with naming + grep for test titles of each checklist item.
  - `rule` TR-13.2: Existing tests count pass >= pre-existing number (no regressions). Evidence: before/after counts in final run report.
  - `rubric` TR-13.3: Test quality (assertions specific, not smoke-only). Scale 1–5: 1 = only 200s asserted, 3 = includes DB side effects, 5 = checks audit rows + negative paths + RBAC boundaries. Threshold >=4. Evidence = code review of test files.

## Task 14: TypeScript + lint + Prisma validate + build verification

- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 1 through Task 13 all completed
- **Description**:
  - Run, in order, and capture outputs:
    - `apps/api`: `npx prisma validate`
    - `apps/api`: `npm run typecheck`
    - `apps/api`: `npm run lint` (only newly added files need clean; existing ones may have pre-existing warnings that should not regress)
    - `apps/api`: `npm run build`
    - `apps/web-admin`: `npm run typecheck`
    - `apps/web-admin`: `npm run build`
  - Fix any lint/type errors introduced.
- **Acceptance Criteria Addressed**: AC-15, NFR-1 through NFR-6
- **Test Requirements**:
  - `rule` TR-14.1: All 6 commands exit 0. Evidence: captured terminal output per command.
  - `rule` TR-14.2: Any warnings during lint are either pre-existing (baseline before) or justified. Evidence: diff of warnings count.

## Task 15: Browser verification (manual/integrated against localhost:5173)

- **Status**: `pending`
- **Priority**: medium
- **Depends On**: Task 14 builds pass
- **Description**:
  - Start API dev server + web-admin dev server if possible. If not startable due to env, at least walk the routes via React Router rendering in test env.
  - Visit routes: /login → sign in (use the dev-admin seed if exists).
  - Verify navigation to: /admin/dashboard, /admin/users, /admin/facilities, /admin/disputes, /admin/orders, /admin/payments, /admin/transport, /admin/iot, /admin/market-prices, /admin/notifications, /admin/analytics, /admin/settings, /admin/audit-logs.
  - Spot checks:
    - Search users + filters work.
    - Tabs on settings switch.
    - Settings forms have validation.
    - Ban modal needs a reason.
    - Restore button appears only for suspended users.
    - Audit logs table loads.
    - Sign out still works.
  - Do NOT run destructive operations against existing real business data. Use test records or the seed dev-admin only.
- **Acceptance Criteria Addressed**: AC-1, AC-11, AC-13, FR-24 routes all exist
- **Test Requirements**:
  - `rule` TR-15.1: Each new route /admin/settings and /admin/audit-logs renders 200 (or component test render without errors). Evidence: screenshot list or test logs.
  - `rule` TR-15.2: At least 3 non-destructive happy-path interactions verified (e.g. open tabs, submit settings read-only fetch, apply search filter). Evidence: browser console / network log.

## Task 16: Independent Review gate

- **Status**: `pending`
- **Priority**: high
- **Depends On**: All prior tasks completed (queue drained)
- **Description**:
  - Produce `review.md` with independent checkpoints.
  - Perform independent review pass (separate agent or separate self-pass — never trust only the implementer's eyes for final security review).
  - Checkpoints cover: every AC independently evidenced. Security: no secrets in code, passwords hashed not logged, no client-only auth, RBAC endpoint-level enforced, RefreshSession revokes are server-side, audit never leaks tokens. Backend-first: every new button has route + test.
  - If fail: route findings as Issue I-1, I-2.. back into tasks queue as pending remediation.
  - If pass: final Report.
- **Acceptance Criteria Addressed**: All (review pass = exit)
- **Test Requirements**:
  - `rule` TR-16.1: Every AC rule has independent evidence. Every AC rubric >= threshold. Evidence: review.md.
  - `rubric` TR-16.2: Workflow fidelity to Spec Mode; scale 1–5; anchors 1 = skipped phases, 3 = artifacts created but review shallow, 5 = all phases exactly + strong review with evidence. Threshold >=4.
