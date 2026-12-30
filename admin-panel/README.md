# CropNest Admin Panel

Admin dashboard for CropNest platform management (SUPER_ADMIN and ADMIN roles only).

## ⚠️ PORT CONFLICT

This admin panel runs on **port 5173**, which is **also used by the existing web-admin** in `apps/web-admin`.

**You CANNOT run both simultaneously.**

### How to run:

**Option 1: Run this admin panel**

```bash
cd admin-panel
pnpm dev
# Opens on http://localhost:5173
```

**Option 2: Run the existing web-admin**

```bash
npm run dev:web-admin
# Opens on http://localhost:5173 (from root)
```

Choose one or the other, not both.

## Features

- Role-based access control (SUPER_ADMIN, ADMIN)
- Demo authentication (development only)
- Dashboard and admin management tools
- User, farmer, buyer, and storage owner management

## Demo Accounts

```
SUPER_ADMIN:
  Username: super_admin
  Email: super@cropnest.dev
  Password: SuperAdmin123!
  Login ID: CN-000001

ADMIN:
  Username: admin_user
  Email: admin@cropnest.dev
  Password: Admin123!
  Login ID: CN-000002
```

## Development

```bash
# Install dependencies
pnpm install

# Run dev server on port 5173
pnpm dev

# Build for production
pnpm build

# Type checking
pnpm tsc --noEmit

# Start production server
pnpm start
```

## ⚠️ DEMO MODE

This admin panel is currently in **demo mode** and does not connect to the backend API. It uses mock data for testing and development only.

**Demo auth guard:** Demo authentication is disabled in production builds (`process.env.NODE_ENV !== 'production'`).

## Notes

- Do not run with `apps/web-admin` on the same machine
- Backend API integration will be added in a future phase
- Currently uses demo accounts only; real user management comes later
