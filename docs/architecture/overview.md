# Architecture Overview

This document provides a high-level overview of the CropNest system architecture.

## System Context

```
┌───────────────────────────────────────────────────────────┐
│                          CropNest                         │
│                                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  Mobile App  │  │  Web Admin   │  │  IoT Broker  │    │
│  │ (Farmers,    │  │  (Ops/Admin) │  │    (MQTT)    │    │
│  │  Buyers,     │  └──────┬───────┘  └──────┬───────┘    │
│  │  Storage     │         │                  │            │
│  │  Owners)     │         │                  │            │
│  └──────┬───────┘         │                  │            │
│         │ HTTPS / REST    │ HTTPS / REST     │ MQTT       │
│         ▼                 ▼                  ▼            │
│  ┌──────────────────────────────────────────────────┐    │
│  │               REST API (Node.js/Express)         │    │
│  │    ┌───────────┐    ┌────────────┐              │    │
│  │    │  Modules  │    │ Middleware │              │    │
│  │    └───────────┘    └────────────┘              │    │
│  └────────────┬───────────────┬─────────────────────┘    │
│               │               │                          │
│         ┌─────▼────┐    ┌─────▼─────┐     ┌──────────┐  │
│         │PostgreSQL│    │   Redis   │     │  S3 /    │  │
│         │ (Prisma) │    │ (cache +  │     │  Object  │  │
│         │          │    │ rate-lmt) │     │  Storage │  │
│         └──────────┘    └───────────┘     └──────────┘  │
└───────────────────────────────────────────────────────────┘
```

## Modules (Architecture Decision Records to follow in Phase 1)

- **Monorepo**: npm workspaces with hoisted devDependencies
- **Shared types**: Packages compile + re-export for strict cross-app contracts
- **Validation**: Zod is the single source of truth (FE forms + BE controllers)
- **UI Primitives**: @scs/ui ships platform-agnostic barrels; platform adapters per consumer
- **API**: Modular monolith — one server, feature modules (`src/modules/*`), each with its own routes/controller/service/types. Scales to microservices later if required.
- **Realtime**: Redis pub/sub + SSE for sensor alerts / offer updates
- **IoT Ingestion**: Separate MQTT broker (e.g., EMQX/Mosquitto) → service worker forwards to PostgreSQL timeseries tables
- **Authentication**: JWT (short-lived access token + rotating refresh token, signed with RS256 in prod)
- **Payments**: Payment provider abstraction — pluggable adapters (Razorpay default for India, Stripe fallback)
