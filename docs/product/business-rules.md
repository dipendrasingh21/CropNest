# Business Rules

## Pricing & Commissions

- Platform commission is calculated on every `Order.totalAmount` and credited from the payment settlement.
- Commission % depends on role (FPO members get a discount) and commodity category.
- Storage owner sets chamber rates per-commodity per-duration slabs (daily/weekly/monthly).
- Storage bookings confirmed < 24h before check-in are cancellable without penalty; after that, a one-day fee applies.

## Produce & Market

- A `ProduceLot` may have only **one** active `LotListing`. Listing ends when it is sold, cancelled, or moved.
- A `LotOffer` expires after 48 hours if no seller action; counter-offer resets the timer.
- Market prices are ingested daily; 3 consecutive anomalies → flagged for admin review.

## Quality & Dispute

- Disputes must be opened within 48 hours of delivery confirmation with photo/video evidence.
- Disputes reviewed by Admin → outcome: Partial refund / Full refund / Rejected.
- `Review` score affects seller/buyer visibility in marketplace search.
