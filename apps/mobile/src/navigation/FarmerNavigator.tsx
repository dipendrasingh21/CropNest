import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { FarmerHomeScreen } from "../screens/farmer/FarmerHomeScreen";
import { FarmerProfileScreen } from "../screens/farmer/FarmerProfileScreen";
import { FarmerFarmsScreen } from "../screens/farmer/FarmerFarmsScreen";
import { FarmDetailsScreen } from "../screens/farmer/FarmDetailsScreen";
import { FarmFormScreen } from "../screens/farmer/FarmFormScreen";
import { FarmerPlotsScreen } from "../screens/farmer/FarmerPlotsScreen";
import { FarmPlotDetailsScreen } from "../screens/farmer/FarmPlotDetailsScreen";
import { FarmerCropsScreen } from "../screens/farmer/FarmerCropsScreen";
import { FarmerProduceLotsScreen } from "../screens/farmer/FarmerProduceLotsScreen";
import { ProduceLotDetailsScreen } from "../screens/farmer/ProduceLotDetailsScreen";
import { ProduceLotFormScreen } from "../screens/farmer/ProduceLotFormScreen";
import { StorageFacilitiesScreen } from "../screens/farmer/StorageFacilitiesScreen";
import { StorageFacilityDetailsScreen } from "../screens/farmer/StorageFacilityDetailsScreen";
import { FacilityReviewsScreen } from "../screens/farmer/FacilityReviewsScreen";
import { BookStorageScreen } from "../screens/farmer/BookStorageScreen";
import { MyBookingsScreen } from "../screens/farmer/MyBookingsScreen";
import { BookingDetailScreen } from "../screens/farmer/BookingDetailScreen";
import { ChamberTelemetryScreen } from "../screens/farmer/ChamberTelemetryScreen";
import { MarketplaceScreen } from "../screens/farmer/MarketplaceScreen";
import { MarketplaceListingScreen } from "../screens/farmer/MarketplaceListingScreen";
import { MyMarketplaceListingsScreen } from "../screens/farmer/MyMarketplaceListingsScreen";
import { CreateMarketplaceListingScreen } from "../screens/farmer/CreateMarketplaceListingScreen";
import { CreateMarketplaceOfferScreen } from "../screens/farmer/CreateMarketplaceOfferScreen";
import { MarketplaceOfferScreen } from "../screens/farmer/MarketplaceOfferScreen";
import { MyMarketplaceOffersScreen } from "../screens/farmer/MyMarketplaceOffersScreen";
import { MyListingOffersScreen } from "../screens/farmer/MyListingOffersScreen";
import { CreateOrderScreen } from "../screens/farmer/CreateOrderScreen";
import { OrderDetailScreen } from "../screens/farmer/OrderDetailScreen";
import { MyOrdersScreen } from "../screens/farmer/MyOrdersScreen";
import { PaymentStatusScreen } from "../screens/farmer/PaymentStatusScreen";
import { MyTransportsScreen } from "../screens/farmer/MyTransportsScreen";
import { TransportStatusScreen } from "../screens/farmer/TransportStatusScreen";
import { NotificationsScreen } from "../screens/farmer/NotificationsScreen";
import { DisputesScreen } from "../screens/farmer/DisputesScreen";
import { DisputeDetailScreen } from "../screens/farmer/DisputeDetailScreen";
import { MarketPricesScreen } from "../screens/farmer/MarketPricesScreen";
import { FarmerAnalyticsScreen } from "../screens/farmer/FarmerAnalyticsScreen";
import { SmartRateAnalysisScreen } from "../screens/farmer/SmartRateAnalysisScreen";
import { FpoDirectoryScreen } from "../screens/farmer/FpoDirectoryScreen";

export type FarmerStackParamList = {
  FarmerHome: undefined;
  FarmerProfile: undefined;
  FarmerFarms: undefined;
  MarketPrices: { cropId?: string } | undefined;
  CreateFarm: undefined;
  EditFarm: { farmId: string };
  FarmDetails: { farmId: string };
  FarmPlots: { farmId: string };
  FarmPlotDetails: { farmId: string; plotId: string };
  FarmerCrops: undefined;
  FarmerProduceLots: undefined;
  StorageFacilities: undefined;
  StorageFacilityDetails: { facilityId: string };
  FacilityReviews: { facilityId: string; facilityName?: string };
  BookStorage: { facilityId: string; chamberId?: string };
  MyBookings: undefined;
  BookingDetail: { bookingId: string };
  ChamberTelemetry: {
    deviceId?: string;
    facilityId?: string;
    chamberId?: string;
    chamberName?: string;
    facilityName?: string;
  };
  ProduceLotDetails: { lotId: string };
  SmartRateAnalysis: { lotId?: string } | undefined;
  CreateProduceLot: undefined;
  EditProduceLot: { lotId: string };
  Marketplace: undefined;
  MarketplaceListing: { listingId: string };
  MyMarketplaceListings: undefined;
  CreateMarketplaceListing: { produceLotId: string };
  CreateMarketplaceOffer: { listingId: string };
  MarketplaceOffer: { offerId: string };
  MyMarketplaceOffers: undefined;
  MyListingOffers: undefined;
  CreateOrder: { offerId: string };
  OrderDetail: { orderId: string };
  MyOrders: undefined;
  MyTransports: undefined;
  PaymentStatus: { paymentId: string };
  TransportStatus: { transportId: string };
  Notifications: undefined;
  Disputes: { orderId?: string } | undefined;
  DisputeDetail: { disputeId: string };
  Analytics: undefined;
  FpoDirectory: undefined;
};

const Stack = createNativeStackNavigator<FarmerStackParamList>();

export function FarmerNavigator(): React.ReactElement {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="FarmerHome"
        component={FarmerHomeScreen}
        options={{ title: "Farmer Home" }}
      />
      <Stack.Screen
        name="FarmerProfile"
        component={FarmerProfileScreen}
        options={{ title: "Profile" }}
      />
      <Stack.Screen
        name="FpoDirectory"
        component={FpoDirectoryScreen}
        options={{ title: "Join an FPO" }}
      />
      <Stack.Screen name="FarmerFarms" component={FarmerFarmsScreen} options={{ title: "Farms" }} />
      <Stack.Screen name="CreateFarm" component={FarmFormScreen} options={{ title: "Add Farm" }} />
      <Stack.Screen name="EditFarm" component={FarmFormScreen} options={{ title: "Edit farm" }} />
      <Stack.Screen name="FarmDetails" component={FarmDetailsScreen} options={{ title: "Farm" }} />
      <Stack.Screen name="FarmPlots" component={FarmerPlotsScreen} options={{ title: "Plots" }} />
      <Stack.Screen
        name="FarmPlotDetails"
        component={FarmPlotDetailsScreen}
        options={{ title: "Farm plot" }}
      />
      <Stack.Screen name="FarmerCrops" component={FarmerCropsScreen} options={{ title: "Crops" }} />
      <Stack.Screen
        name="FarmerProduceLots"
        component={FarmerProduceLotsScreen}
        options={{ title: "Produce lots" }}
      />
      <Stack.Screen
        name="StorageFacilities"
        component={StorageFacilitiesScreen}
        options={{ title: "Storage facilities" }}
      />
      <Stack.Screen
        name="StorageFacilityDetails"
        component={StorageFacilityDetailsScreen}
        options={{ title: "Storage facility" }}
      />
      <Stack.Screen
        name="FacilityReviews"
        component={FacilityReviewsScreen}
        options={{ title: "Facility Reviews" }}
      />
      <Stack.Screen
        name="BookStorage"
        component={BookStorageScreen}
        options={{ title: "Book storage" }}
      />
      <Stack.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{ title: "My bookings" }}
      />
      <Stack.Screen
        name="BookingDetail"
        component={BookingDetailScreen}
        options={{ title: "Booking" }}
      />
      <Stack.Screen
        name="ChamberTelemetry"
        component={ChamberTelemetryScreen}
        options={{ title: "Chamber Climate Monitor" }}
      />
      <Stack.Screen
        name="ProduceLotDetails"
        component={ProduceLotDetailsScreen}
        options={{ title: "Produce lot" }}
      />
      <Stack.Screen
        name="SmartRateAnalysis"
        component={SmartRateAnalysisScreen}
        options={{ title: "Smart Rate" }}
      />
      <Stack.Screen
        name="CreateProduceLot"
        component={ProduceLotFormScreen}
        options={{ title: "Add produce lot" }}
      />
      <Stack.Screen
        name="EditProduceLot"
        component={ProduceLotFormScreen}
        options={{ title: "Edit produce lot" }}
      />
      <Stack.Screen
        name="Marketplace"
        component={MarketplaceScreen}
        options={{ title: "Marketplace" }}
      />
      <Stack.Screen
        name="MarketplaceListing"
        component={MarketplaceListingScreen}
        options={{ title: "Listing" }}
      />
      <Stack.Screen
        name="MyMarketplaceListings"
        component={MyMarketplaceListingsScreen}
        options={{ title: "My listings" }}
      />
      <Stack.Screen
        name="CreateMarketplaceListing"
        component={CreateMarketplaceListingScreen}
        options={{ title: "Create listing" }}
      />
      <Stack.Screen
        name="CreateMarketplaceOffer"
        component={CreateMarketplaceOfferScreen}
        options={{ title: "Make offer" }}
      />
      <Stack.Screen
        name="MarketplaceOffer"
        component={MarketplaceOfferScreen}
        options={{ title: "Offer" }}
      />
      <Stack.Screen
        name="MyMarketplaceOffers"
        component={MyMarketplaceOffersScreen}
        options={{ title: "My offers" }}
      />
      <Stack.Screen
        name="MyListingOffers"
        component={MyListingOffersScreen}
        options={{ title: "Listing offers" }}
      />
      <Stack.Screen
        name="CreateOrder"
        component={CreateOrderScreen}
        options={{ title: "Create order" }}
      />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: "Order" }} />
      <Stack.Screen name="MyOrders" component={MyOrdersScreen} options={{ title: "My orders" }} />
      <Stack.Screen
        name="MyTransports"
        component={MyTransportsScreen}
        options={{ title: "My transports" }}
      />
      <Stack.Screen
        name="PaymentStatus"
        component={PaymentStatusScreen}
        options={{ title: "Payment status" }}
      />
      <Stack.Screen
        name="TransportStatus"
        component={TransportStatusScreen}
        options={{ title: "Transport status" }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: "Notifications" }}
      />
      <Stack.Screen name="Disputes" component={DisputesScreen} options={{ title: "Disputes" }} />
      <Stack.Screen
        name="DisputeDetail"
        component={DisputeDetailScreen}
        options={{ title: "Dispute Details" }}
      />
      <Stack.Screen
        name="MarketPrices"
        component={MarketPricesScreen}
        options={{ title: "Market Prices" }}
      />
      <Stack.Screen
        name="Analytics"
        component={FarmerAnalyticsScreen}
        options={{ title: "Analytics & Insights" }}
      />
    </Stack.Navigator>
  );
}
export {};
