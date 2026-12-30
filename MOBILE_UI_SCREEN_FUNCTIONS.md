# Mobile App UI Screen and Button Function Reference

This document inventories the current mobile screen components and their user-facing actions. It is intended to give an AI coding assistant context before redesigning a screen.

## Project context

- App: React Native + Expo + TypeScript (`apps/mobile`)
- Navigation: React Navigation; route definitions are in `apps/mobile/src/navigation`
- Screen source: `apps/mobile/src/screens`
- Authentication sessions restore across app restarts. Access and refresh tokens are stored with Expo SecureStore; the user profile is stored with AsyncStorage.
- Inventory: **62 screen components** — Auth 4, Buyer 5, Farmer 38, Storage Owner 11, Transporter 4.
- The list below describes behavior wired in the screen source, not a count of every visual control. Input fields and platform navigation controls are not all buttons.
- Some button callbacks are inline `navigation.navigate(...)` expressions or mutations rather than named functions. Their action is described below as implemented.

## Auth screens

### 1. Authenticated home

File: [AuthenticatedHomeScreen.tsx](apps/mobile/src/screens/auth/AuthenticatedHomeScreen.tsx)

- **Sign out** — `handleLogout()`; logs the user out.

### 2. Login

File: [LoginScreen.tsx](apps/mobile/src/screens/auth/LoginScreen.tsx)

- **Show/hide password** — toggles `setShowPassword(...)`.
- **Forgot password** — shows an alert that password recovery is not configured; it does not reset a password.
- **Sign in** — `handleSubmit()`; submits the login form.
- **Create account** — navigates to `Register`.

### 3. Register

File: [RegisterScreen.tsx](apps/mobile/src/screens/auth/RegisterScreen.tsx)

- **Create account / submit** — `handleSubmit()`; submits the registration form.
- **Already have an account / sign in** — navigates to `Login`.

### 4. Role home placeholder

File: [RoleHomePlaceholderScreen.tsx](apps/mobile/src/screens/auth/RoleHomePlaceholderScreen.tsx)

- **Sign out** — calls the session `signOut()` action.

## Buyer screens

### 5. Buyer home

File: [BuyerHomeScreen.tsx](apps/mobile/src/screens/buyer/BuyerHomeScreen.tsx)

- **Browse marketplace** — opens `Marketplace`.
- **Cart** — opens `Cart`.

### 6. Buyer marketplace

File: [BuyerMarketplaceScreen.tsx](apps/mobile/src/screens/buyer/BuyerMarketplaceScreen.tsx)

- **Refresh** — runs `query.refetch()`.
- **Marketplace item** — opens `MarketplaceListing` with the selected `listingId`.
- **Cart** — opens `Cart`.

### 7. Buyer listing details

File: [BuyerListingScreen.tsx](apps/mobile/src/screens/buyer/BuyerListingScreen.tsx)

- **Add to cart** — `addToCart()`; adds the selected listing to the cart. On success, navigates to `Cart`.

### 8. Cart

File: [CartScreen.tsx](apps/mobile/src/screens/buyer/CartScreen.tsx)

- **Retry** — refetches the cart.
- **Browse marketplace** — opens `Marketplace`.
- **Decrease quantity** — updates the selected cart item's quantity, with a minimum of `0.001 kg`.
- **Increase quantity** — updates the selected cart item's quantity.
- **Remove item** — removes the selected cart item.
- **Proceed to Checkout** — opens `Checkout`.
- **Clear cart** — clears the cart; disabled while the clear request is pending.

### 9. Checkout

File: [CheckoutScreen.tsx](apps/mobile/src/screens/buyer/CheckoutScreen.tsx)

- **Retry** — refetches cart data.
- **Back to marketplace** — opens `Marketplace`.
- **Back to cart** — opens `Cart`.
- **Place order / checkout** — runs `checkoutMutation`; on success, displays the resulting order number.

## Farmer screens

### 10. Booking detail

File: [BookingDetailScreen.tsx](apps/mobile/src/screens/farmer/BookingDetailScreen.tsx)

- **Live Chamber Conditions (IoT)** — opens `ChamberTelemetry` for the booking's facility/chamber.
- **Cancel booking** — `handleCancel()`; cancels the booking when its status allows cancellation.
- **Confirmation alert** — cancellation is confirmed through an alert; its OK action returns to the previous screen.

### 11. Book storage

File: [BookStorageScreen.tsx](apps/mobile/src/screens/farmer/BookStorageScreen.tsx)

- **Choose chamber** — selects or deselects a chamber (`setChamberId`).
- **Choose produce lot** — selects a lot (`setProduceLotId`).
- **Book storage / submit** — `submit()`; creates the booking. On success, replaces the current route with `BookingDetail`.
- **Back to facility** — available in the error/alert flow; returns to the previous screen.

### 12. Chamber telemetry

File: [ChamberTelemetryScreen.tsx](apps/mobile/src/screens/farmer/ChamberTelemetryScreen.tsx)

- No explicit screen-level `onPress` action found. Displays chamber telemetry data/status.

### 13. Create marketplace listing

File: [CreateMarketplaceListingScreen.tsx](apps/mobile/src/screens/farmer/CreateMarketplaceListingScreen.tsx)

- **Create draft listing** — `submit()`; creates a draft marketplace listing.

### 14. Create marketplace offer

File: [CreateMarketplaceOfferScreen.tsx](apps/mobile/src/screens/farmer/CreateMarketplaceOfferScreen.tsx)

- **Submit offer** — `submit()`; submits an offer for a listing.

### 15. Create order

File: [CreateOrderScreen.tsx](apps/mobile/src/screens/farmer/CreateOrderScreen.tsx)

- **Confirm order** — `confirm()`; confirms/creates the order for the selected offer.

### 16. Dispute detail

File: [DisputeDetailScreen.tsx](apps/mobile/src/screens/farmer/DisputeDetailScreen.tsx)

- No explicit screen-level `onPress` action found. Displays the selected dispute details.

### 17. Disputes

File: [DisputesScreen.tsx](apps/mobile/src/screens/farmer/DisputesScreen.tsx)

- **Show/hide dispute form** — toggles the create form and clears its form/success messages.
- **Create dispute / submit** — `handleCreateDispute()`; creates a dispute.
- **Dispute row** — opens `DisputeDetail` with the selected `disputeId`.

### 18. Facility reviews

File: [FacilityReviewsScreen.tsx](apps/mobile/src/screens/farmer/FacilityReviewsScreen.tsx)

- **Rating stars** — `setRating(star)`; selects a rating.
- **Submit review** — `handleSubmitReview()`; submits the facility review.

### 19. Farm details

File: [FarmDetailsScreen.tsx](apps/mobile/src/screens/farmer/FarmDetailsScreen.tsx)

- **View plots** — opens `FarmPlots` for the farm.
- **Edit farm** — opens `EditFarm` for the farm.
- **Delete farm** — `confirmDelete()`; asks for confirmation, then deletes the farm.

### 20. Farmer analytics

File: [FarmerAnalyticsScreen.tsx](apps/mobile/src/screens/farmer/FarmerAnalyticsScreen.tsx)

- No explicit screen-level `onPress` action found. Displays farmer analytics.

### 21. Farmer crops

File: [FarmerCropsScreen.tsx](apps/mobile/src/screens/farmer/FarmerCropsScreen.tsx)

- No explicit screen-level `onPress` action found. Displays crop information.

### 22. Farmer farms

File: [FarmerFarmsScreen.tsx](apps/mobile/src/screens/farmer/FarmerFarmsScreen.tsx)

- **Add a New Farm** — opens `CreateFarm`.
- **Farm card** — opens `FarmDetails` with the selected `farmId`.

### 23. Farmer home

File: [FarmerHomeScreen.tsx](apps/mobile/src/screens/farmer/FarmerHomeScreen.tsx)

- **View farms** — opens `FarmerFarms`.
- **View crops** — opens `FarmerCrops`.
- **View storage** — opens `StorageFacilities`.
- **Produce lots** — opens `FarmerProduceLots`.
- **Marketplace** — opens `Marketplace`.
- **My marketplace listings** — opens `MyMarketplaceListings`.
- **My marketplace offers** — opens `MyMarketplaceOffers`.
- **Offers on my listings** — opens `MyListingOffers`.
- **Notifications** — opens `Notifications`.
- **Disputes** — opens `Disputes`.
- **Market prices / price banner** — opens `MarketPrices`.
- **Chamber telemetry** — opens `ChamberTelemetry`.
- **Analytics** — opens `Analytics`.
- **Review your profile** — opens `FarmerProfile`.

### 24. Farmer plots

File: [FarmerPlotsScreen.tsx](apps/mobile/src/screens/farmer/FarmerPlotsScreen.tsx)

- **Plot row** — opens `FarmPlotDetails` for the selected plot.
- **Add plot** — `addPlot()`; creates a plot for the current farm.
- **Delete plot** — confirmation action runs the delete mutation for the selected plot.

### 25. Farmer produce lots

File: [FarmerProduceLotsScreen.tsx](apps/mobile/src/screens/farmer/FarmerProduceLotsScreen.tsx)

- **Add produce lot** — opens `CreateProduceLot`.
- **Produce lot row** — opens `ProduceLotDetails` with the selected `lotId`.

### 26. Farmer profile

File: [FarmerProfileScreen.tsx](apps/mobile/src/screens/farmer/FarmerProfileScreen.tsx)

- **Save profile** — `save()`; saves the profile form.

### 27. Farm form

File: [FarmFormScreen.tsx](apps/mobile/src/screens/farmer/FarmFormScreen.tsx)

- **Save / submit** — `submit()`; creates or updates the farm depending on the form mode.

### 28. Farm plot details

File: [FarmPlotDetailsScreen.tsx](apps/mobile/src/screens/farmer/FarmPlotDetailsScreen.tsx)

- No explicit screen-level `onPress` action found. Displays the selected plot details.

### 29. Marketplace listing details

File: [MarketplaceListingScreen.tsx](apps/mobile/src/screens/farmer/MarketplaceListingScreen.tsx)

- **Make an offer** — opens `CreateMarketplaceOffer` for the selected `listingId`.

### 30. Marketplace offer details

File: [MarketplaceOfferScreen.tsx](apps/mobile/src/screens/farmer/MarketplaceOfferScreen.tsx)

- **Withdraw offer** — `cancel.mutateAsync(offer.id)`; withdraws the selected offer.
- **Create order** — opens `CreateOrder` with the selected `offerId`.

### 31. Marketplace

File: [MarketplaceScreen.tsx](apps/mobile/src/screens/farmer/MarketplaceScreen.tsx)

- **Listing card** — opens `MarketplaceListing` with the selected `listingId`.

### 32. Market prices

File: [MarketPricesScreen.tsx](apps/mobile/src/screens/farmer/MarketPricesScreen.tsx)

- **Crop selector** — selects the crop (`setSelectedCropId`).
- **All markets** — clears the market filter (`setSelectedMarket(undefined)`).
- **Market selector** — filters by the selected market (`setSelectedMarket(...)`).
- **Refresh Rates** — refetches the latest price and price history queries.

### 33. My bookings

File: [MyBookingsScreen.tsx](apps/mobile/src/screens/farmer/MyBookingsScreen.tsx)

- **Booking row** — opens `BookingDetail` with the selected `bookingId`.

### 34. Offers on my listings

File: [MyListingOffersScreen.tsx](apps/mobile/src/screens/farmer/MyListingOffersScreen.tsx)

- **Accept** — `update.mutateAsync(...)` with status `ACCEPTED`.
- **Reject** — `update.mutateAsync(...)` with status `REJECTED`.

### 35. My marketplace listings

File: [MyMarketplaceListingsScreen.tsx](apps/mobile/src/screens/farmer/MyMarketplaceListingsScreen.tsx)

- **Marketplace** — opens `Marketplace`.
- **Listing row** — opens `MarketplaceListing` for the selected `listingId`.
- **Publish** — changes the listing status to `ACTIVE`.
- **Pause** — changes the listing status to `PAUSED`.

### 36. My marketplace offers

File: [MyMarketplaceOffersScreen.tsx](apps/mobile/src/screens/farmer/MyMarketplaceOffersScreen.tsx)

- **Offer row** — opens `MarketplaceOffer` with the selected `offerId`.

### 37. My orders

File: [MyOrdersScreen.tsx](apps/mobile/src/screens/farmer/MyOrdersScreen.tsx)

- **Order row** — opens `OrderDetail` with the selected `orderId`.

### 38. My transports

File: [MyTransportsScreen.tsx](apps/mobile/src/screens/farmer/MyTransportsScreen.tsx)

- **Transport card** — opens `TransportStatus` with the selected `transportId`.

### 39. Notifications

File: [NotificationsScreen.tsx](apps/mobile/src/screens/farmer/NotificationsScreen.tsx)

- **Mark all as read** — runs `markAllAsReadMutation`.
- **Refresh** — `handleRefresh()` / refetches notifications.
- **Notification row** — `handleMarkAsRead()`; marks the selected notification as read, then refetches.

### 40. Order detail

File: [OrderDetailScreen.tsx](apps/mobile/src/screens/farmer/OrderDetailScreen.tsx)

- **Raise/view dispute** — opens `Disputes` with the current `orderId`.

### 41. Payment status

File: [PaymentStatusScreen.tsx](apps/mobile/src/screens/farmer/PaymentStatusScreen.tsx)

- No explicit screen-level `onPress` action found. Displays payment status/result.

### 42. Produce lot details

File: [ProduceLotDetailsScreen.tsx](apps/mobile/src/screens/farmer/ProduceLotDetailsScreen.tsx)

- **Compare sell or store** — opens `SmartRateAnalysis` for the selected `lotId`.
- **Mark as booked** — updates the produce lot status to `BOOKED`.
- **Create marketplace listing** — opens `CreateMarketplaceListing` with the selected `produceLotId`.
- **Edit lot** — opens `EditProduceLot` for the selected `lotId`.
- **Delete lot** — `remove()`; confirms/deletes the lot.

### 43. Produce lot form

File: [ProduceLotFormScreen.tsx](apps/mobile/src/screens/farmer/ProduceLotFormScreen.tsx)

- **Crop selector** — selects a crop and clears the current variety selection.
- **Variety selector** — selects a variety (`setVarietyId`).
- **Grade selector** — selects a grade (`setGradeId`).
- **Farm selector** — selects a farm (`setFarmId`).
- **Save / submit** — runs React Hook Form validation, then `submit()` to create or update the produce lot.

### 44. Smart Rate analysis

File: [SmartRateAnalysisScreen.tsx](apps/mobile/src/screens/farmer/SmartRateAnalysisScreen.tsx)

- **Select produce lot** — `selectLot(...)`; chooses the lot for analysis.
- **Retry** — refetches produce lots.
- **Retry analysis** — `submit()`; reruns the sell-versus-store analysis.

### 45. Storage facilities

File: [StorageFacilitiesScreen.tsx](apps/mobile/src/screens/farmer/StorageFacilitiesScreen.tsx)

- **My Bookings** — opens `MyBookings`.
- **Refresh** — refetches the facilities list.
- **Facility card** — opens `StorageFacilityDetails` with the selected `facilityId`.

### 46. Storage facility details

File: [StorageFacilityDetailsScreen.tsx](apps/mobile/src/screens/farmer/StorageFacilityDetailsScreen.tsx)

- **Reviews** — opens `FacilityReviews` with the selected facility ID/name.
- **Book storage** — opens `BookStorage` for the selected facility.

### 47. Transport status

File: [TransportStatusScreen.tsx](apps/mobile/src/screens/farmer/TransportStatusScreen.tsx)

- No explicit screen-level `onPress` action found. Displays the selected transport status.

> **Farmer screen count note:** The farmer section above contains 38 components; numbering continues across role sections, so this section's entries are numbered 10–47.

## Storage Owner screens

### 48. Owner booking detail

File: [OwnerBookingDetailScreen.tsx](apps/mobile/src/screens/storage/OwnerBookingDetailScreen.tsx)

- **Booking status action** — `handleStatusUpdate(newStatus)`; updates the booking to the status selected from the actions available for that booking.

### 49. Owner bookings

File: [OwnerBookingsScreen.tsx](apps/mobile/src/screens/storage/OwnerBookingsScreen.tsx)

- **Refresh** — refetches bookings.
- **Booking row** — opens `OwnerBookingDetail` with the selected `bookingId`.

### 50. Owner chamber form

File: [OwnerChamberFormScreen.tsx](apps/mobile/src/screens/storage/OwnerChamberFormScreen.tsx)

- **Save / submit** — `handleSubmit()`; creates or updates a chamber depending on the form mode.

### 51. Owner chambers

File: [OwnerChambersScreen.tsx](apps/mobile/src/screens/storage/OwnerChambersScreen.tsx)

- **Add chamber** — opens `CreateChamber` for the current facility.
- **Refresh** — refetches chambers.
- **Chamber row** — opens `OwnerChamberDetails` with the facility and chamber IDs.
- **Empty-state add chamber** — opens `CreateChamber`.

### 52. Owner facilities

File: [OwnerFacilitiesScreen.tsx](apps/mobile/src/screens/storage/OwnerFacilitiesScreen.tsx)

- **Add facility** — opens `CreateFacility`.
- **Refresh** — refetches facilities.
- **Facility row** — opens `OwnerFacilityDetails` for the selected `facilityId`.
- **Empty-state add facility** — opens `CreateFacility`.

### 53. Owner facility details

File: [OwnerFacilityDetailsScreen.tsx](apps/mobile/src/screens/storage/OwnerFacilityDetailsScreen.tsx)

- **Manage chambers** — opens `OwnerChambers` for the facility.
- **Manage pricing** — opens `OwnerPricing` for the facility.
- **Edit facility** — opens `EditFacility`.

### 54. Owner facility form

File: [OwnerFacilityFormScreen.tsx](apps/mobile/src/screens/storage/OwnerFacilityFormScreen.tsx)

- **Save / submit** — `handleSubmit()`; creates or updates the facility. Shows success/error feedback and returns on success.

### 55. Owner pricing form

File: [OwnerPricingFormScreen.tsx](apps/mobile/src/screens/storage/OwnerPricingFormScreen.tsx)

- **Save / submit** — `handleSubmit()`; creates or updates pricing. Shows success/error feedback and returns on success.

### 56. Owner pricing

File: [OwnerPricingScreen.tsx](apps/mobile/src/screens/storage/OwnerPricingScreen.tsx)

- **Add pricing** — opens `CreatePricing` for the facility.
- **Refresh** — refetches pricing.
- **Pricing row** — opens `EditPricing` with the facility and price IDs.
- **Empty-state add pricing** — opens `CreatePricing`.

### 57. Storage owner home

File: [StorageOwnerHomeScreen.tsx](apps/mobile/src/screens/storage/StorageOwnerHomeScreen.tsx)

- **Facilities** — opens `OwnerFacilities`.
- **Bookings** — opens `OwnerBookings`.
- **Create facility** — opens `CreateFacility`.
- **Profile** — opens `StorageOwnerProfile`.

### 58. Storage owner profile

File: [StorageOwnerProfileScreen.tsx](apps/mobile/src/screens/storage/StorageOwnerProfileScreen.tsx)

- **Sign out** — `handleLogout()`; clears the session and resets navigation to the signed-out flow.

## Transporter screens

### 59. Transporter home

File: [TransporterHomeScreen.tsx](apps/mobile/src/screens/transporter/TransporterHomeScreen.tsx)

- **View my transports** — opens `TransporterTransports`.
- **Profile** — opens `TransporterProfile`.

### 60. Transporter profile

File: [TransporterProfileScreen.tsx](apps/mobile/src/screens/transporter/TransporterProfileScreen.tsx)

- **Sign out** — `handleLogout()`; clears the session.

### 61. Transporter transport detail

File: [TransporterTransportDetailScreen.tsx](apps/mobile/src/screens/transporter/TransporterTransportDetailScreen.tsx)

- **Retry** — refetches the selected transport.
- **Transport status action** — `handleStatusUpdate(status)`; updates the transport to the selected status.

### 62. Transporter transports

File: [TransporterTransportsScreen.tsx](apps/mobile/src/screens/transporter/TransporterTransportsScreen.tsx)

- **Retry** — refetches transports after an error.
- **Refresh** — refetches the transport list.
- **Transport row** — opens `TransporterTransportDetail` with the selected `transportId`.

## Reusable behavior and UI guidance for AI redesigns

When asking an AI to redesign a screen, include the screen's source file and the matching entry above. Ask it to:

1. Change presentation/layout only unless a behavior change is explicitly requested.
2. Keep the existing handler names, `onPress` callbacks, navigation route names/params, form validation, loading/disabled states, API mutations, and error/success feedback.
3. Keep the existing React Native/Expo and TypeScript patterns; do not replace the screen with HTML, web-only controls, or a different framework.
4. Preserve accessibility labels and existing empty/loading/error states.
5. Return the complete updated `.tsx` file and report any behavior that could not be preserved.

After implementation, validate with:

```powershell
npm run typecheck --workspace=@scs/mobile
npm run lint --workspace=@scs/mobile
```

This reference reflects the current screen source. If button behavior changes later, update the matching entry here.
