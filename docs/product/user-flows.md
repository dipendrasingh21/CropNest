# User Flows

## Farmer — Store Produce

1. Farmer opens app → authenticates
2. Creates **Farm** and **FarmPlot** (once)
3. After harvest → creates a **ProduceLot** (crop, variety, qty, photos, farm)
4. Taps **Book Storage** → search/filter nearby facilities (geo + commodity + price)
5. Selects facility, chamber type, duration → creates **StorageBooking** (status: PENDING)
6. Storage owner approves booking → Farmer transports produce
7. Storage owner performs QC, marks lot **IN_STORAGE** → `LotMovement` recorded
8. Farmer toggles **Sell / Hold** on the lot → triggers marketplace listing or keeps in hold

## Buyer — Purchase Produce

1. Buyer searches marketplace (commodity, grade, region, price range)
2. Views `LotListing` detail page → QA data, QC photos, seller rating
3. Creates **LotOffer** (price, qty, terms)
4. Farmer receives offer notification → Accept / Reject / Counter
5. On Accept: **Order** created, payment link issued
6. Buyer pays → escrow; Transport booking auto-suggested
7. Transport completed + buyer confirms receipt → settlement released to farmer + platform commission

## Storage Owner — Revenue

1. Registers facility → Admin KYC approval
2. Configures chambers, capacity, price slabs, allowed commodities
3. Approves/denies incoming bookings
4. Performs intake QC → marks produce IN_STORAGE
5. Monitors sensor dashboard; gets proactive alerts
6. Releases produce (manual + QR sign-off) on exit
