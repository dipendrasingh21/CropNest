# CropNest

A mobile-first agricultural cold-storage platform connecting farmers, storage facility owners, and buyers with integrated marketplace, transport logistics, IoT monitoring, and market intelligence.

## Project Purpose

CropNest addresses post-harvest losses in agriculture by providing:

- **Cold Storage Booking**: Farmers can find and book cold storage facilities near them
- **Produce Lot Management**: Track agricultural produce from farm to market
- **Marketplace**: Direct buying/selling of stored produce with transparent pricing
- **Transport Logistics**: Coordinate refrigerated transport for produce
- **IoT Monitoring**: Real-time temperature/humidity monitoring in storage facilities
- **Market Intelligence**: Live commodity prices and demand forecasting
- **Sell-Hold Feature**: Farmers can hold produce in storage while waiting for better prices

## Project Structure

The project uses a **monorepo** structure with npm workspaces:

```
CropNest/
├── admin-panel/      # NEW: Admin-only UI (port 5173, separate from workspaces)
├── apps/
│   ├── mobile/       # React Native + Expo mobile app (farmers, buyers, storage owners)
│   ├── mobile-app/   # NEW: Role-based web UI for all users (port 5174)
│   ├── web-admin/    # React + Vite admin dashboard (port 5173, do not run with admin-panel)
│   └── api/          # Node.js + Express + Prisma REST API (port 3000)
├── packages/
│   ├── shared-types/ # Shared TypeScript type definitions
│   ├── validation/   # Shared Zod validation schemas
│   ├── config/       # Shared configuration constants
│   └── ui/           # Shared UI component library
├── docs/             # Architecture, product, API, and deployment docs
├── scripts/          # Development and deployment scripts
└── .github/          # CI/CD workflows
```

### ⚠️ Port Conflict Notice

- `admin-panel` and `apps/web-admin` both use port 5173
- **Cannot run simultaneously**
- Choose one or the other when running locally

## Tech Stack

### Mobile App (apps/mobile)

- **Framework**: React Native 0.73+ with Expo SDK 50+
- **Language**: TypeScript
- **Navigation**: React Navigation 6
- **State Management**: Zustand + TanStack Query
- **Forms**: React Hook Form + Zod
- **Networking**: Axios
- **Animations**: React Native Reanimated
- **Gestures**: React Native Gesture Handler
- **Localization**: i18next (English + Hindi)

### Backend API (apps/api)

- **Runtime**: Node.js 20+
- **Framework**: Express 4
- **Language**: TypeScript
- **ORM**: Prisma 5
- **Database**: PostgreSQL 16
- **Cache**: Redis (optional, rate limiting/sessions)
- **Auth**: JWT (access + refresh tokens)
- **Validation**: Zod
- **Logging**: Winston / Pino

### Admin Web (apps/web-admin)

- **Framework**: React 18
- **Build Tool**: Vite 5
- **Language**: TypeScript
- **Routing**: React Router 6
- **Data Fetching**: TanStack Query
- **HTTP**: Axios
- **Styling**: CSS Modules / SCSS

### Shared Packages

- **@scs/shared-types**: Domain types & interfaces used across all apps
- **@scs/validation**: Zod schemas (frontend form + backend API validation)
- **@scs/config**: Environment constants, enums, app-wide settings
- **@scs/ui**: Cross-platform UI primitives (Button, Input, Card, Badge, Modal, Loading, EmptyState, ErrorState)

## Folder Structure

Refer to [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) for roadmap phases.

```
CropNest/
├── apps/
│   ├── mobile/           # React Native Expo mobile app
│   │   ├── assets/       # Images, icons, fonts
│   │   └── src/
│   │       ├── api/          # API client, endpoints, types
│   │       ├── components/   # Reusable components (common, forms, cards, etc.)
│   │       ├── config/       # App configuration
│   │       ├── constants/    # Static constants
│   │       ├── features/     # Feature modules (auth, farmer, buyer, storage, etc.)
│   │       ├── hooks/        # Custom React hooks
│   │       ├── i18n/         # Translations (en, hi)
│   │       ├── navigation/   # Navigators (Root, Auth, Farmer, Buyer, StorageOwner)
│   │       ├── screens/      # Screen components
│   │       ├── services/     # Business service layer
│   │       ├── stores/       # Zustand stores
│   │       ├── theme/        # Design system (colors, typography, spacing, radius)
│   │       ├── types/        # Mobile-specific types
│   │       ├── utils/        # Utility functions
│   │       └── App.tsx       # App entry point
│   │
│   ├── api/              # Express + Prisma REST API
│   │   ├── src/
│   │   │   ├── config/       # Env, database, redis config
│   │   │   ├── middleware/   # Auth, error, rate-limit, validation, role
│   │   │   ├── modules/      # Domain modules (auth, users, storage, marketplace, etc.)
│   │   │   ├── common/       # Errors, logger, pagination, response, utils
│   │   │   ├── routes/       # Route aggregator
│   │   │   ├── app.ts        # Express app setup
│   │   │   └── server.ts     # Server entry point
│   │   ├── prisma/       # Schema, migrations, seed
│   │   └── tests/        # Jest/Vitest tests
│   │
│   └── web-admin/        # React + Vite admin dashboard
│       └── src/
│           ├── api/          # API layer
│           ├── components/   # UI components
│           ├── layouts/      # Page layouts
│           ├── navigation/   # Navigation config
│           ├── pages/        # Route pages
│           ├── hooks/        # Custom hooks
│           ├── stores/       # State stores
│           ├── types/        # Admin-specific types
│           ├── utils/        # Utilities
│           ├── theme/        # Theme config
│           ├── App.tsx       # App router
│           └── main.tsx      # Vite entry
│
├── packages/
│   ├── shared-types/         # Shared domain types
│   ├── validation/           # Zod validation schemas
│   ├── config/               # Shared config & constants
│   └── ui/                   # Shared UI components
│
├── docs/
│   ├── architecture/         # System design docs
│   ├── product/              # Requirements, user flows, business rules
│   ├── api/                  # API documentation
│   └── deployment/           # Deployment guides
│
├── scripts/                  # Helper scripts
├── .github/workflows/        # CI pipeline
│
├── .env.example              # Environment variable template
├── .gitignore
├── package.json              # Root workspace manifest
├── tsconfig.base.json        # Base TS config (strict, noUncheckedIndexedAccess, etc.)
├── README.md
└── IMPLEMENTATION_STATUS.md  # Roadmap tracker
```

## Setup Requirements

- **Node.js**: >= 20.10.0 (LTS recommended)
- **npm**: >= 10.0.0
- **PostgreSQL**: >= 15 (for API database)
- **Redis**: >= 7 (optional, for caching & rate limiting)
- **Expo Go**: Installed on your iOS/Android device (for mobile app)
- **Android Studio** / **Xcode**: Optional, for emulators (for mobile)

## Installation

1. **Clone the repository**

```bash
git clone <repository-url>
cd CropNest
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

```bash
cp .env.example .env
# Edit .env with your actual values (database URL, secrets, API keys, etc.)
```

4. **Set up the database (API)**

```bash
# Copy API env template
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env with DATABASE_URL, JWT_SECRET, etc.

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database (once implemented)
npm run prisma:seed
```

## Development Commands

Run from the repository **root** using npm workspaces:

| Command                   | Description                                                 |
| ------------------------- | ----------------------------------------------------------- |
| `npm run dev:api`         | Start the API server in dev mode (nodemon/ts-node) on :3000 |
| `npm run dev:mobile`      | Start Expo dev server (Metro bundler)                       |
| `npm run dev:web-admin`   | Start Vite admin dev server on :5173                        |
| `npm run build`           | Build all workspaces that have a build script               |
| `npm run build:api`       | Build API to `apps/api/dist`                                |
| `npm run build:web-admin` | Build admin to `apps/web-admin/dist`                        |
| `npm run typecheck`       | Run `tsc --noEmit` across all workspaces                    |
| `npm run lint`            | Run ESLint across all workspaces                            |
| `npm run test`            | Run tests in every workspace                                |
| `npm run format`          | Format code with Prettier                                   |
| `npm run format:check`    | Check formatting (CI)                                       |
| `npm run prisma:generate` | Generate Prisma Client (API workspace)                      |
| `npm run prisma:migrate`  | Run pending Prisma migrations (API workspace)               |
| `npm run prisma:seed`     | Run Prisma seed script (API workspace)                      |
| `npm run prisma:studio`   | Open Prisma Studio (DB browser)                             |

To run a command inside a specific workspace:

```bash
npm run <script> --workspace=@scs/<name>
# Examples:
npm run test --workspace=@scs/api
npm run lint --workspace=@scs/mobile
```

## Environment Configuration

Copy the root `.env.example` to `.env` and fill in values. Keys required:

| Variable               | Purpose                                                                |
| ---------------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`         | PostgreSQL connection string (Prisma)                                  |
| `JWT_SECRET`           | Access token signing key                                               |
| `JWT_REFRESH_SECRET`   | Refresh token signing key                                              |
| `REDIS_URL`            | Redis connection string                                                |
| `API_URL`              | Public URL to the API (used by mobile/web clients)                     |
| `MAP_API_KEY`          | Maps provider (Google / Mapbox / HERE) for facility & farm geolocation |
| `PAYMENT_PROVIDER_KEY` | Payment gateway (Stripe / Razorpay) secret key                         |
| `OBJECT_STORAGE_URL`   | S3-compatible bucket URL (produce photos, documents)                   |
| `IOT_BROKER_URL`       | MQTT broker URL for sensor ingestion                                   |
| `MARKET_DATA_API_KEY`  | Agri commodity market data provider key                                |

## Database Setup

The API uses **Prisma ORM** with PostgreSQL. The `prisma/schema.prisma` file defines all domain entities:
User, Role, FarmerProfile, BuyerProfile, FPO, Farm, FarmPlot, Crop, CropVariety, Grade,
StorageFacility, StorageType, StorageChamber, StorageFeature, StoragePrice, StorageBooking,
ProduceLot, LotMovement, LotListing, LotOffer, Order, OrderItem, Payment, Transporter,
TransportVehicle, TransportBooking, SensorDevice, SensorReading, StorageAlert,
MarketPrice, Notification, Review, Dispute, Document, Commission, AuditLog.

Commands:

```bash
npm run prisma:generate   # Regenerate @prisma/client types
npm run prisma:migrate    # Apply migrations (dev: uses dev DB)
npm run prisma:seed       # Populate seed data
npm run prisma:studio     # GUI browser for your database
```

## Project Roadmap

See [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) for phase-by-phase status:

| Phase | Focus                                                        | Status        |
| ----- | ------------------------------------------------------------ | ------------- |
| 0     | Project Structure & Scaffolding                              | **COMPLETED** |
| 1     | Foundation (Shared types, Validation, Config, UI, DB schema) | PENDING       |
| 2     | Authentication (Register, Login, Roles, JWT)                 | PENDING       |
| 3     | Storage (Facilities, Chambers, Pricing, Bookings)            | PENDING       |
| 4     | Produce Lots (Farm entry, Grading, Movements, QC)            | PENDING       |
| 5     | Marketplace (Listings, Offers, Search, Catalog)              | PENDING       |
| 6     | Orders & Payments (Checkout, Invoices, Settlements)          | PENDING       |
| 7     | Transport (Vendors, Vehicles, Bookings, Tracking)            | PENDING       |
| 8     | Market Intelligence (Prices, Trends, Demand)                 | PENDING       |
| 9     | IoT (Sensors, Alerts, Real-time monitoring)                  | PENDING       |
| 10    | AI (Price forecasting, recommendations, shelf-life)          | PENDING       |
