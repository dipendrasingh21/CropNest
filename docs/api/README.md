a# API Documentation

REST API base path: `/api/v1`

## Modules

| Prefix           | Module        | Description                                      |
| ---------------- | ------------- | ------------------------------------------------ |
| `/auth`          | Auth          | Register, login, refresh, logout, password reset |
| `/users`         | Users         | Profile CRUD, role queries, KYC documents        |
| `/farmers`       | Farmers       | Farmer profiles, farms, plots                    |
| `/buyers`        | Buyers        | Buyer profiles, GST/TIN, verification            |
| `/fpos`          | FPOs          | FPO profiles, member management                  |
| `/storage`       | Storage       | Facilities, chambers, prices, features           |
| `/bookings`      | Bookings      | Storage booking lifecycle                        |
| `/lots`          | Lots          | Produce lots, movements, QC                      |
| `/marketplace`   | Marketplace   | Listings, search, watchlist                      |
| `/offers`        | Offers        | Offers, counters, accept/reject                  |
| `/orders`        | Orders        | Order items, status, invoices                    |
| `/payments`      | Payments      | Charges, refunds, settlements, escrow            |
| `/transport`     | Transport     | Transporters, vehicles, bookings                 |
| `/market-prices` | Market Prices | Daily prices, trend data                         |
| `/sell-hold`     | Sell/Hold     | Toggle produce lot status                        |
| `/notifications` | Notifications | Inbox, mark read, preferences                    |
| `/reviews`       | Reviews       | Ratings, moderation                              |
| `/disputes`      | Disputes      | Tickets, evidence, resolution                    |
| `/iot`           | IoT           | Devices, readings, alerts                        |
| `/admin/*`       | Admin         | Super-user endpoints                             |

Full OpenAPI 3 schema will be generated in Phase 1 and published here.
