# Database Architecture

## Storage Engine

- **PostgreSQL 16+** as the primary OLTP store
- **Prisma 5** ORM with auto-generated typed client
- Timeseries data (sensor readings) — PostgreSQL with BRIN index + table partitioning by month
- Optional: TimescaleDB extension for IoT heavy deployments

## Entity Groups (Phase 1 schema fills these)

**Identity & Access**

- `User`, `Role`, `AuditLog`, `Document`

**Agricultural**

- `FarmerProfile`, `BuyerProfile`, `FPO`, `Farm`, `FarmPlot`, `Crop`, `CropVariety`, `Grade`

**Cold Storage**

- `StorageFacility`, `StorageType`, `StorageChamber`, `StorageFeature`, `StoragePrice`, `StorageBooking`

**Produce & Marketplace**

- `ProduceLot`, `LotMovement`, `LotListing`, `LotOffer`, `Order`, `OrderItem`, `Payment`, `Commission`

**Logistics**

- `Transporter`, `TransportVehicle`, `TransportBooking`

**IoT & Monitoring**

- `SensorDevice`, `SensorReading`, `StorageAlert`

**Market Intel**

- `MarketPrice`

**Engagement & Disputes**

- `Notification`, `Review`, `Dispute`

## Key Relationships

- A `User` has exactly one role profile: `FarmerProfile` / `BuyerProfile` / (storage owner) / `Transporter` / admin
- A `ProduceLot` belongs to a `FarmerProfile`, lives in a `StorageChamber`, has a timeline of `LotMovement`s
- A `LotListing` publishes a `ProduceLot` to the marketplace; a `LotOffer` is a buyer's bid
- An accepted `LotOffer` creates an `Order` which triggers `Payment`, `TransportBooking`, and a `Commission`
- `SensorReading` rows accumulate per `SensorDevice` per `StorageChamber`; threshold violations create `StorageAlert`s

## Migration Strategy

- Prisma migrations live in `apps/api/prisma/migrations/`
- Each PR that modifies `schema.prisma` must include one migration file (commit the `.sql`)
- Seed data is idempotent; run with `npm run prisma:seed`
