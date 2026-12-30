# CropNest Multi-Role UI & Auth Integration Plan

## Overview

Integrate two new UIs (admin panel and role-based mobile app) with demo data only (no backend calls). Add authentication with captcha, username/loginId support, and role-based access control. Work in discrete, testable parts.

**CRITICAL:** No new UI may call the backend. No API client or base URL.

## Project Structure

```
apps/
  ├── api              # Existing backend (port 3000)
  ├── mobile-app       # NEW: Role-based UI for all users (port 5174)
  ├── web-admin        # Existing admin UI (port 5173, unchanged)
  └── mobile           # Existing mobile (Expo, unchanged)

admin-panel/          # NEW: Admin-only UI (port 5173, separate from workspaces)
```

**⚠️ IMPORTANT:** `admin-panel` and `apps/web-admin` both use port 5173.
They **cannot run together**. Run only one at a time.

## Part 1: Folder Setup & Port Configuration

### 1.1 Copy New UIs to Target Locations

- Copy `_incoming/crop-nest-admin-panel-ui` → `admin-panel/` (keep outside workspaces)
- Copy `_incoming/CropNest-rolebase-UI/apps/mobile-app` → `apps/mobile-app`
- **DO NOT** copy api, web-admin, packages, or mobile folders from role-based UI

### 1.2 Add README Warning

**File: `admin-panel/README.md`**

Add this warning at the top:

```
⚠️  PORT CONFLICT: This admin panel uses port 5173.
    apps/web-admin ALSO uses port 5173.

    You CANNOT run both together. Run only one at a time:
    - To run this admin panel: pnpm dev (from admin-panel/)
    - To run web-admin: npm run dev:web-admin (from root)
```

### 1.3 Configure Ports

**Admin Panel (`admin-panel/next.config.mjs`):**

- Dev port: 5173 (via environment or package.json script)
- Keep separate node_modules and package.json

**Role-based Mobile App (`apps/mobile-app/vite.config.ts`):**

- Dev port: 5174

### 1.4 Update Root package.json

Add script to track both dev servers:

```json
"dev:admin-panel": "cd admin-panel && pnpm dev"
```

Note in root README that this must run in a separate terminal from other workspaces.

### 1.5 Verify All Build (Do NOT Run)

```bash
# Commands to test after Part 1 is complete:

# Backend
npm run build:api

# Admin panel
cd admin-panel && pnpm build

# Role UI
npm run build --workspace=@scs/mobile-app

# Typecheck all
npm run typecheck
```

---

## Part 2: Admin Panel UI (Demo Auth Only)

### 2.1 Add Login Page Structure

**File: `admin-panel/app/auth/page.tsx`**

Create a login page with:

- Email/Phone/Username input field (single input accepting any identifier)
- Password field
- Captcha placeholder (shows after 3 failed attempts)
- Submit button
- Demo credentials display (for testing)

**Rules:**

- Role is determined by the account record, **never** by user input
- No role picker UI
- Failed attempts counter stored in component state

### 2.2 Add Demo Accounts

**File: `admin-panel/lib/demo-auth.ts`** (DEMO ONLY, cannot run in production build)

Define demo accounts:

```typescript
// ⚠️  DEMO ONLY - DO NOT DEPLOY TO PRODUCTION
SUPER_ADMIN:
  - loginId: CN-000001
  - username: super_admin
  - email: super@cropnest.dev
  - password: SuperAdmin123!
  - role: SUPER_ADMIN

ADMIN:
  - loginId: CN-000002
  - username: admin_user
  - email: admin@cropnest.dev
  - password: Admin123!
  - role: ADMIN
```

Role is a **property of the account**, determined during login validation.

**Demo Guard:** Wrap demo auth in `if (process.env.NODE_ENV !== 'production')` or similar check.

### 2.3 Implement Auth State Management

**File: `admin-panel/lib/auth-service.ts`** (keep all auth logic here)

Export:

```typescript
function login(identifier, password): LoginResult;
function logout(): void;
function getCurrentUser(): User | null;
function getPermittedPages(): Page[];
function requiresAuth(): Middleware;
```

**Logic:**

- Accept any identifier (username/email/phone/loginId)
- Verify password
- Extract role from account record
- For ADMIN role, fetch permitted pages
- Store session in memory (no backend connection)

### 2.4 Add Role-Based Route Protection

**File: `admin-panel/app/(panel)/layout.tsx`**

Middleware checks:

- Route `/(panel)/*` requires auth
- SUPER_ADMIN: access all pages
- ADMIN: check permitted pages list from auth-service
- Redirect to login if not authenticated
- Redirect to 403 if permission denied (not just typing URL)

### 2.5 Add Logout

Add logout button in layout header. Clears session and redirects to login.

### 2.6 Key Files to Create

```
admin-panel/
  ├── app/
  │   ├── auth/
  │   │   └── page.tsx           # Login page
  │   ├── (panel)/
  │   │   ├── layout.tsx         # Route protection + header with logout
  │   │   └── page.tsx           # Dashboard (default)
  │   └── 403.tsx                # Permission denied page
  └── lib/
      ├── demo-auth.ts           # Demo accounts + login logic
      └── auth-service.ts        # Singleton auth state manager
```

---

## Part 3: Role-Based Mobile App UI (Demo Auth Only)

### 3.1 Add Login Page

**File: `apps/mobile-app/src/pages/LoginPage.tsx`**

Same structure as admin panel:

- Single identifier input (email/phone/username/loginId)
- Password input
- Captcha placeholder (after 3 failed attempts)
- Role display for demo accounts (read-only, not editable)

### 3.2 Add Demo Accounts (Multi-Role)

**File: `apps/mobile-app/src/lib/demo-auth.ts`** (DEMO ONLY, cannot run in production build)

```typescript
// ⚠️  DEMO ONLY - DO NOT DEPLOY TO PRODUCTION
FARMER:
  - loginId: CN-100001
  - username: farmer_user
  - email: farmer@cropnest.dev
  - password: Farmer123!

BUYER:
  - loginId: CN-200001
  - username: buyer_user
  - email: buyer@cropnest.dev
  - password: Buyer123!

TRANSPORTER:
  - loginId: CN-300001
  - username: transport_user
  - email: transport@cropnest.dev
  - password: Transport123!

STORAGE_OWNER:
  - loginId: CN-400001
  - username: storage_user
  - email: storage@cropnest.dev
  - password: Storage123!

FPO:
  - loginId: CN-500001
  - username: fpo_user
  - email: fpo@cropnest.dev
  - password: FPO123!
```

**IMPORTANT:**

- Remove any demo "admin" account that can access all workspaces
- Admin accounts are not allowed in this UI
- Demo guard: wrap in `if (process.env.NODE_ENV !== 'production')` check

### 3.3 Implement Auth State Management

**File: `apps/mobile-app/src/lib/auth-service.ts`**

```typescript
function login(identifier, password): LoginResult;
function logout(): void;
function getCurrentUser(): User | null;
function getAvailablePages(): Page[]; // Pages for current role only
```

**Logic:**

- Accept any identifier
- Verify against demo accounts
- Extract role from account
- Only show pages for that role
- Store session in React Context/Zustand

### 3.4 Add Role-Based Navigation

**File: `apps/mobile-app/src/App.tsx` (or main routing)**

- If not authenticated → LoginPage
- If authenticated → show navigation + pages for current role only
- Trying to access another role's page → 403 or redirect to home
- Add logout in header

### 3.5 Key Files to Create

```
apps/mobile-app/src/
  ├── pages/
  │   ├── LoginPage.tsx
  │   ├── FarmerDashboard.tsx
  │   ├── BuyerDashboard.tsx
  │   ├── TransporterDashboard.tsx
  │   ├── StorageOwnerDashboard.tsx
  │   └── FPODashboard.tsx
  ├── components/
  │   ├── ProtectedRoute.tsx
  │   └── NavBar.tsx
  ├── lib/
  │   ├── demo-auth.ts           # Demo accounts
  │   ├── auth-service.ts        # Auth state manager
  │   └── role-pages.ts          # Role → pages mapping
  └── App.tsx                     # Main routing + context
```

---

## Part 4: Backend API Updates (Demo Data → Real Auth)

**NOTE:** UIs currently use demo data. No connection to backend yet. These changes prepare the backend for future integration.

### 4.1 Update POST /api/v1/auth/login

**File: `apps/api/src/modules/auth/auth.controller.ts` & `auth.service.ts`**

**New Request Body:** `{ identifier, password, captchaToken? }`

Keep existing bodies working:

- `{ email, password }`
- `{ phone, password }`

**New Field:** `identifier` (email, phone, username, or loginId)

**Failed Login Tracking:** Count failed attempts per identifier + IP on the server (not browser). After 3 failures, require `captchaToken`. Same error message for unknown user & wrong password.

**Response** includes:

```typescript
{
  user: {
    id,
    email,
    phone,
    name,
    role,            // NEW: from User.role
    username,        // NEW
    loginId,         // NEW
    permissions: []  // NEW: for ADMIN/SUPER_ADMIN
  },
  accessToken,
  tokenType,
  refreshToken
}
```

### 4.2 Add Username & LoginId to User Model

**New Migration:** `add_username_and_login_id` (DO NOT RUN YET - will ask for approval)

```prisma
model User {
  id        String  @id @default(cuid())
  username  String? @unique   // Case-insensitive, no "@", not digits-only, doesn't start with "CN-"
  loginId   String? @unique   // Server-generated from sequence, never reused
  email     String? @unique
  phone     String? @unique
  passwordHash String?
  name      String
  role      UserRole
  // ... existing fields
}

model LoginIdSequence {
  id    String @id @default(cuid())
  value BigInt @default(1)  // Next loginId: CN-{value}
}
```

**Username Rules:**

- Unique (case-insensitive comparison)
- No "@" character
- Not digits-only (not "123456")
- Must not start with "CN-"
- Existing users may have NULL username

**LoginId Generation:**

- Use database sequence to prevent collisions
- Format: CN-{6-digit number} (CN-000001, CN-000002, etc.)
- Never reused
- Generated on user creation
- Can be assigned during registration or by admin

**Backfill Script (ask for approval before running):** `prisma/backfill-login-ids.ts`

- Generate sequential loginIds for all existing users
- Use sequence table to track next value

### 4.3 Add Cloudflare Turnstile Integration

**New File:** `apps/api/src/lib/captcha.ts`

```typescript
async function verifyCaptchaToken(token: string): Promise<boolean>;
// POST https://challenges.cloudflare.com/turnstile/validate
// Return verified boolean
```

**Failed Attempt Tracking:** `apps/api/src/lib/failed-logins.ts`

- Track per IP + identifier (email/phone/username/loginId)
- In-memory cache with TTL (1 hour) or Redis
- After 3 failed attempts, set `captchaRequired` flag
- Return same error message for unknown user & wrong password
- Clear counter on successful login

**Update Auth Service:**

- Check `captchaRequired` before validation
- If required but not provided, return 429 (rate limit) with `{ captchaRequired: true }`
- If provided, verify via `verifyCaptchaToken()`
- If invalid, return 401 with generic message
- If valid but credentials still wrong, return 401

**apps/mobile (Expo) & web-admin:** Keep working without captcha requirement. If they cannot show captcha yet, do not require it.

**Config:** Add to `.env.example`

```
TURNSTILE_SECRET_KEY=your_secret_key
TURNSTILE_SITE_KEY=your_public_key
```

### 4.4 Enforce Role & Permissions

**New Middleware:** `apps/api/src/middleware/check-permissions.middleware.ts`

```typescript
export function checkPermission(requiredPermissions: AdminPermission[]) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });

    const userPermissions = req.user.permissions || [];
    if (req.user.role !== "SUPER_ADMIN") {
      const hasPermission = requiredPermissions.some((p) => userPermissions.includes(p));
      if (!hasPermission) return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}
```

Apply to routes requiring specific permissions (e.g., user management, admin controls).

### 4.5 Update /api/v1/auth/me

**Include:**

```typescript
{
  id,
  email,
  phone,
  name,
  role,
  username,
  loginId,
  permissions: []  // from AdminPermissionAssignment
}
```

### 4.6 Admin-Only Operations

**Update User Management Routes:**

- Only SUPER_ADMIN can create/delete/modify ADMIN or SUPER_ADMIN roles
- Regular admins can manage users of other roles
- Enforce in middleware before controller

### 4.7 Update CORS

**File:** `apps/api/src/config/env.ts` or `app.ts`

```typescript
CORS_ORIGIN=http://localhost:5173,http://localhost:5174
```

Update CORS middleware to allow both new UIs.

### 4.8 Key Files to Update/Create

```
apps/api/
  ├── prisma/
  │   ├── schema.prisma          # Add username, loginId
  │   └── migrations/
  │       ├── add_username_and_login_id.sql
  │       └── _migration.lock
  │   └── backfill-login-ids.ts  # Generate loginIds
  ├── src/
  │   ├── lib/
  │   │   └── captcha.ts         # Turnstile verification
  │   ├── middleware/
  │   │   ├── check-permissions.middleware.ts
  │   │   └── auth.middleware.ts # Update to track failed attempts
  │   └── modules/auth/
  │       ├── auth.controller.ts # Update login endpoint
  │       └── auth.service.ts    # Add captcha logic + username support
  └── .env.example               # Add TURNSTILE_* keys + CORS_ORIGIN
```

---

## Execution Order & Testing Checkpoints

### Checkpoint 1: Folder & Port Setup

- [ ] Admin panel copied to `admin-panel/`
- [ ] Role UI copied to `apps/mobile-app`
- [ ] Ports configured (5173, 5174)
- [ ] README warning added to admin-panel
- [ ] Both build successfully
- [ ] Typecheck passes
- [ ] No new API calls or axios/fetch client in either UI

**Test:** Verify ports, check that UIs have no backend calls.
Run `npm run typecheck` and `npm run build` for both UIs.

### Checkpoint 2: Admin Panel Auth (Demo)

- [ ] Login page renders
- [ ] Demo accounts work (SUPER_ADMIN, ADMIN)
- [ ] Captcha placeholder shows after 3 failures
- [ ] Role protection works (ADMIN sees only permitted pages)
- [ ] Logout clears session
- [ ] Cannot access `/(panel)/*` without auth

**Test:** Try both roles, test URL access, verify 403 on denied pages.

### Checkpoint 3: Role UI Auth (Demo)

- [ ] Login page renders
- [ ] Demo accounts work (all 5 roles)
- [ ] No "admin" account that accesses all workspaces
- [ ] Each role only sees its own pages
- [ ] Captcha placeholder shows after 3 failures
- [ ] Logout works

**Test:** Try each role, verify navigation locked to that role.

### Checkpoint 4: Backend Auth & Schema

- [ ] `username` and `loginId` fields added
- [ ] Migration runs successfully
- [ ] Backfill script generates sequential loginIds
- [ ] `POST /api/v1/auth/login` accepts `{ identifier, password, captchaToken? }`
- [ ] Old `{ email, password }` and `{ phone, password }` still work
- [ ] Response includes `username`, `loginId`, `role`, `permissions`
- [ ] Captcha validation works (can test with invalid token for now)
- [ ] Failed attempts tracked, error messages identical for unknown user & wrong password

**Test:** Use curl/Postman to test all 3 login formats, verify captcha required after 3 failures.

### Checkpoint 5: Permissions & CORS

- [ ] Admin permission system implemented
- [ ] Only SUPER_ADMIN can manage admins
- [ ] CORS allows http://localhost:5173 and http://localhost:5174
- [ ] Permission checks enforced on protected routes

**Test:** Verify CORS headers, test permission enforcement with fake tokens.

---

## Commands to Run All Three (After All Parts Complete)

```bash
# Terminal 1: Backend API (port 3000)
npm run dev:api

# Terminal 2: Admin Panel (port 5173, SEPARATE TERMINAL, cannot run with web-admin)
cd admin-panel
pnpm dev

# Terminal 3: Role UI (port 5174)
npm run dev --workspace=@scs/mobile-app
```

**⚠️ Remember:** admin-panel and web-admin both use 5173. Run only ONE.

---

## Key Constraints & Rules

✅ **DO:**

- Keep auth logic in one file per UI
- Use demo data only (no backend calls yet)
- Mark demo auth with "DEMO ONLY" comments
- Support multiple identifier formats (email/phone/username/loginId)
- Track failed attempts per IP + identifier on server
- Return identical errors for security
- Generate sequential loginIds from database sequence (CN-000001, etc.)
- Apply production check: `if (process.env.NODE_ENV !== 'production')` for demo auth
- Keep apps/mobile (Expo) and web-admin login working

❌ **DON'T:**

- Link UIs to backend yet (no API calls, demo data only)
- Delete/commit `_incoming/` folders
- Run `setup:super-admin` or any database reset
- Apply migrations without asking for approval first
- Edit old migrations
- Commit secrets or `.env`
- Use non-unique loginIds or usernames
- Allow admin accounts in role UI
- Require captcha from apps/mobile or web-admin without asking first
- Change apps/mobile or web-admin code

---

## Success Criteria for Part 1

✅ Both new UIs copied to correct locations
✅ No backend API calls in either UI
✅ Ports configured: admin-panel → 5173, mobile-app → 5174
✅ README warning in admin-panel about port conflict with web-admin
✅ Both build successfully
✅ Typecheck passes
✅ Tests pass (existing tests still work)
✅ Changed files documented and shown to user
