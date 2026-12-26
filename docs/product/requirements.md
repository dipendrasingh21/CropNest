# Product Requirements

## Vision

To reduce post-harvest agricultural losses by 30%+ by connecting producers, storage, and markets on a single trusted network.

## Core User Roles

| Role                                    | Primary Goal                                           |
| --------------------------------------- | ------------------------------------------------------ |
| **Farmer**                              | Store produce safely, get a fair price, reduce waste   |
| **Buyer** (Trader, Retailer, Processor) | Source graded produce at transparent prices            |
| **Storage Owner**                       | Optimize chamber utilization & revenue                 |
| **Transporter**                         | Deliver perishables with cold-chain integrity          |
| **FPO Admin**                           | Aggregate members' produce for bulk pricing            |
| **Platform Admin**                      | Governance, KYC, approvals, dispute resolution, config |

## MVP Features (Phases 1–6)

- [x] 0: Project structure
- [ ] 1: Foundation (types, validators, shared UI, DB schema)
- [ ] 2: Multi-role signup, login, KYC, profile
- [ ] 3: Storage directory + booking workflow + storage owner onboarding
- [ ] 4: Produce lot intake with QC/grading, timeline, movement tracking
- [ ] 5: Marketplace (listings, offers, search/filter, watchlist)
- [ ] 6: Order checkout, payment gateway, settlements, commissions
- [ ] 7: Transport booking, ETA, driver assignment
- [ ] 8: Market prices dashboard, alerts, trends
- [ ] 9: IoT sensors, alerts, realtime dashboards
- [ ] 10: AI price & shelf-life forecasts

## Non-Functional Requirements

- Mobile-first: Mobile app works offline-first where possible (TanStack Query persistence)
- Localization: English + Hindi (official), extensible to regional languages
- Accessibility: AA compliance (ARIA, readable contrast, screen reader friendly nav)
- Performance: API p95 < 400ms for primary endpoints; mobile TTI < 2.5s on 4G
- Security: OWASP top 10 mitigations, CORS, rate limit, parameterized queries (Prisma), signed cookies, JWT best practices
- Auditability: All mutations tracked in `AuditLog`
