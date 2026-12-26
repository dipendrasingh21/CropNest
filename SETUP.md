# CropNest Setup Guide

## Prerequisites (Required Tools)

Ye tools install karein before starting:

- **Node.js**: v20+ (LTS version recommended)
- **npm**: v10+
- **PostgreSQL**: v15+ (for database)
- **Redis**: v7+ (optional, for caching)
- **Git**: Latest version
- **Expo Go App**: Mobile testing ke liye (Android/iOS device pe install karein)

---

## Step 1: Clone Repository

```bash
git clone <your-repo-url>
cd CropNest
```

---

## Step 2: Install Dependencies

Root directory mein run karein:

```bash
npm install
```

Ye saare workspaces (api, mobile, web-admin, packages) ke dependencies install karega.

---

## Step 3: Environment Setup

### Root Environment Variables

```bash
# Copy environment template
cp .env.example .env
```

`.env` file edit karein aur values update karein:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/smart_cold_storage?schema=public
JWT_SECRET=your-jwt-secret-key-here-change-in-production
JWT_REFRESH_SECRET=your-jwt-refresh-secret-key-here-change-in-production
REDIS_URL=redis://localhost:6379
API_URL=http://localhost:3000/api
MAP_API_KEY=your-map-api-key-here
GEOAPIFY_API_KEY=your-geoapify-api-key-here
PAYMENT_PROVIDER_KEY=your-payment-provider-key-here
OBJECT_STORAGE_URL=https://your-object-storage.example.com
IOT_BROKER_URL=mqtt://localhost:1883
MARKET_DATA_API_KEY=your-market-data-api-key-here
```

### API Environment Variables

```bash
# Copy API env template
cp apps/api/.env.example apps/api/.env
```

`apps/api/.env` file edit karein:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/smart_cold_storage?schema=public
JWT_SECRET=your-jwt-secret-key-here
JWT_REFRESH_SECRET=your-jwt-refresh-secret-key-here
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
REDIS_URL=redis://localhost:6379
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
AUTH_RATE_LIMIT_MAX_REQUESTS=20
```

### Production configuration

Set production values in the deployment platform's secret/configuration store;
do not commit production `.env` files or paste secrets into source control.
The API requires `DATABASE_URL`, `NODE_ENV=production`, `PORT`,
`JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`,
`JWT_REFRESH_EXPIRES_IN`, and `CORS_ORIGIN`. Use separate randomly generated
JWT secrets of at least 32 characters and list only the exact HTTPS origins
used by the deployed admin and clients. Set `TRUST_PROXY` only to the known
number of trusted reverse-proxy hops.

The production host was not selected for this workspace, so no remote
environment was changed. After setting the host's variables, deploy database
changes with `npm run prisma:migrate:deploy --workspace=@scs/api`; do not use
`prisma migrate reset` against production.

The current API does not include a Razorpay checkout, webhook, or signature
verification flow. Do not treat payment records as gateway-confirmed payments
or configure production Razorpay credentials until that integration has been
implemented and verified with sandbox credentials.

### Mobile Environment Variables

```bash
# Copy mobile env template
cp apps/mobile/.env.example apps/mobile/.env
```

`apps/mobile/.env` file edit karein:

```env
API_URL=http://localhost:3000/api
MAP_API_KEY=your-map-api-key-here
GEOAPIFY_API_KEY=your-geoapify-api-key-here
```

### Web Admin Environment Variables

```bash
# Copy web-admin env template
cp apps/web-admin/.env.example apps/web-admin/.env
```

`apps/web-admin/.env` file edit karein:

```env
VITE_API_URL=http://localhost:3000/api
```

---

## Step 4: Database Setup

### PostgreSQL Start

Windows mein:

```bash
# PostgreSQL service start karein
# Control Panel > Administrative Tools > Services > PostgreSQL service start
```

Linux/Mac:

```bash
# Start PostgreSQL service
sudo service postgresql start
# OR
brew services start postgresql
```

### Database Migrations

Root directory mein run karein:

```bash
# Prisma client generate karein
npm run prisma:generate

# Database migrations run karein
npm run prisma:migrate

# Seed data insert karein (optional)
npm run prisma:seed
```

### Optional Development Admin

The regular seed does not create an admin account. To explicitly provision one for local development, set `DEV_ADMIN_NAME`, `DEV_ADMIN_EMAIL`, and `DEV_ADMIN_PASSWORD` in `apps/api/.env`, then run:

```bash
npm run prisma:seed:dev-admin --workspace=@scs/api
```

This command only runs with `NODE_ENV=development`, requires a password of at least 8 characters (matching account registration), never prints credentials, and refuses to promote non-admin accounts. Resetting an existing admin password additionally requires `DEV_ADMIN_RESET_PASSWORD=true`.

### FPO workflows

1. A Super Admin assigns the `FPO` role to an active manager account, then creates
   and verifies the organization in **Admin → FPO Payouts**.
2. Farmers submit membership requests from **Join an FPO** in the mobile app.
   The verified FPO manager approves or rejects requests in the FPO Hub.
3. FPO buyers use the multi-item marketplace cart for bulk procurement.
4. The FPO manager can submit a payout request for an approved member. An Admin
   reviews it and, after completing the transfer outside CropNest, records its
   reference. CropNest does not initiate transfers.

### Prisma Studio (Database GUI)

```bash
npm run prisma:studio
```

Ye browser mein database UI open karega.

---

## Step 5: Running Services

### Option A: Run All Services Together

```bash
# Saare dev servers start karein
npm run dev
```

### Option B: Run Individual Services

#### API Server (Backend)

```bash
# API server start karein (port 3000)
npm run dev:api
```

API URL: `http://localhost:3000`

#### Mobile App (Expo)

```bash
# Expo dev server start karein
npm run dev:mobile
```

Options:

- **QR Code scan karein**: Expo Go app mein `a` key dabayein ya terminal mein shown QR code scan karein
- **Android Emulator**: `npm run android`
- **iOS Simulator**: `npm run ios`
- **Web browser**: `npm run web`

#### Mobile Web (Prebuilt Static)

```bash
# Serve prebuilt mobile web at http://localhost:8082/
npm run serve:mobile-web
```

This serves the prebuilt Expo web export from `apps/mobile/dist-web-step57/`.

#### Web Admin Dashboard

```bash
# Admin dashboard start karein (port 5173)
npm run dev:web-admin
```

Admin URL: `http://localhost:5173`

---

## Step 6: Docker Setup (Optional)

### Docker Compose Start

Agar `docker-compose.yml` file hai:

```bash
# Start all services with Docker
docker-compose up -d

# Logs dekhein
docker-compose logs -f

# Stop services
docker-compose down
```

### Individual Docker Build

```bash
# API Docker build
cd apps/api
docker build -t cropnest-api .
docker run -p 3000:3000 cropnest-api
```

---

## Common Development Commands

### Build Commands

```bash
# Saare workspaces build karein
npm run build

# API build karein
npm run build:api

# Web admin build karein
npm run build:web-admin
```

### Testing

```bash
# Saare tests run karein
npm run test

# API tests only
npm run test --workspace=@scs/api

# Mobile tests only
npm run test --workspace=@scs/mobile
```

### Code Quality

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Format code
npm run format

# Check formatting
npm run format:check
```

### Database Commands

```bash
# Prisma client regenerate
npm run prisma:generate

# New migration create
npm run prisma:migrate

# Reset database (warning: data lost)
npx prisma migrate reset

# Seed database
npm run prisma:seed

# Open Prisma Studio
npm run prisma:studio
```

---

## Workspace-Specific Commands

Individual workspace mein specific commands run karne ke liye:

```bash
# Format: npm run <script> --workspace=@scs/<name>

# API workspace commands
npm run dev --workspace=@scs/api
npm run build --workspace=@scs/api
npm run test --workspace=@scs/api
npm run lint --workspace=@scs/api

# Mobile workspace commands
npm run start --workspace=@scs/mobile
npm run android --workspace=@scs/mobile
npm run ios --workspace=@scs/mobile
npm run lint --workspace=@scs/mobile

# Web Admin workspace commands
npm run dev --workspace=@scs/web-admin
npm run build --workspace=@scs/web-admin
npm run lint --workspace=@scs/web-admin
```

---

## Troubleshooting

### Issue: "Module not found" Error

```bash
# Root mein dependencies reinstall karein
rm -rf node_modules package-lock.json
npm install
```

### Issue: Database Connection Failed

```bash
# PostgreSQL running hai check karein
# Windows: Services mein PostgreSQL service check karein
# Linux/Mac: sudo service postgresql status

# DATABASE_URL check karein apps/api/.env mein
# Database user/password correct hain
```

### Issue: Prisma Client Not Generated

```bash
npm run prisma:generate
```

### Issue: Port Already in Use

```bash
# Windows: Port 3000 pe process find karein
netstat -ano | findstr :3000
# Kill process: taskkill /PID <pid> /F

# Linux/Mac:
lsof -ti:3000 | xargs kill -9
```

### Issue: Expo Metro Bundler Error

```bash
# Cache clear karein
cd apps/mobile
npx expo start --clear
```

### Issue: Permission Denied (Linux/Mac)

```bash
# Scripts mein executable permission de
chmod +x scripts/*.sh
```

---

## Project Structure Overview

```
CropNest/
├── apps/
│   ├── api/          # Backend API (Node.js + Express + Prisma)
│   ├── mobile/       # Mobile App (React Native + Expo)
│   └── web-admin/    # Admin Dashboard (React + Vite)
├── packages/
│   ├── shared-types/ # Shared TypeScript types
│   ├── validation/   # Zod validation schemas
│   ├── config/       # Shared configuration
│   └── ui/           # Shared UI components
├── docs/             # Documentation
└── scripts/          # Helper scripts
```

---

## Quick Start Summary

Pehli baar setup karne ke liye:

```bash
# 1. Clone
git clone <repo-url>
cd CropNest

# 2. Install
npm install

# 3. Environment setup
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/mobile/.env.example apps/mobile/.env
cp apps/web-admin/.env.example apps/web-admin/.env
# Edit .env files with your values

# 4. Database setup
npm run prisma:generate
npm run prisma:migrate

# 5. Run services
npm run dev:api        # Terminal 1 - Backend (port 3000)
npm run dev:mobile     # Terminal 2 - Mobile (Expo)
npm run dev:web-admin  # Terminal 3 - Admin (port 5173)
```

## Windows: Run API and Admin

Open two PowerShell terminals in the `CropNest` project root. The API requires
PostgreSQL to be running and `apps/api/.env` to be configured.

```powershell
# Terminal 1 - API
Set-Location "C:\path\to\CropNest"
npm run dev:api
```

```powershell
# Terminal 2 - Admin web
Set-Location "C:\path\to\CropNest"
npm run dev:web-admin
```

Open `http://localhost:5173`. Check the API at `http://localhost:3000/health`.
The development admin API URL is configured in `apps/web-admin/.env.local`.

## Windows: Build and Install Android APK

The mobile app is an Expo project and uses EAS Build to create an installable
APK. The `preview` profile in `apps/mobile/eas.json` is configured for APK
output. Install Android Studio only if you want to run a local Android
emulator; an EAS cloud build requires an Expo account.

Before creating an APK, set `EXPO_PUBLIC_API_BASE_URL` to an API address that
the phone can reach. `localhost` inside an installed APK refers to the phone,
not the computer running the API. For testing on the same Wi-Fi, use the
computer's LAN IP (for example `http://192.168.1.25:3000/api/v1`) and allow
inbound port 3000 through the computer's firewall.

```powershell
Set-Location "C:\path\to\CropNest\apps\mobile"
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_BASE_URL --value "http://<PC-LAN-IP>:3000/api/v1" --visibility plaintext
npx eas-cli@latest build --platform android --profile preview
```

Replace `<PC-LAN-IP>` with the computer's actual Wi-Fi IPv4 address. The
development API must be running and reachable from the phone; the API CORS
configuration must also allow the admin web origin if using the admin in a
browser. On the first `eas init`, link or create the Expo project when
prompted. When the cloud build finishes, open its build URL on the Android
phone to download and install the APK. For a production store release, use the
`production` profile instead; it creates an Android App Bundle (AAB), not an
APK.

---

## Additional Resources

- **Main README**: [README.md](./README.md)
- **Implementation Status**: [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md)
- **API Documentation**: [docs/api/README.md](./docs/api/README.md)
- **Deployment Guide**: [docs/deployment/README.md](./docs/deployment/README.md)

---

## Support

Agar koi issue aaye:

1. Project docs check karein
2. Environment variables verify karein
3. Database connection test karein
4. Node.js version check karein (`node --version`)

---

**Happy Coding! 🚀**
