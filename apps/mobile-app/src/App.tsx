import { type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { MenuScreen } from "./screens/MenuScreen";
import { NotFound } from "./screens/NotFound";
import { OrderDetails, OrdersScreen } from "./screens/Orders";
import { ProfileScreen } from "./screens/ProfileScreen";
import { Landing } from "./screens/auth/Landing";
import { DemoLogin } from "./screens/auth/DemoLogin";
import { ForgotPassword } from "./screens/auth/ForgotPassword";
import { Login } from "./screens/auth/Login";
import { Logout } from "./screens/auth/Logout";
import { ProfileSetup } from "./screens/auth/ProfileSetup";
import { Register } from "./screens/auth/Register";
import { ResetPassword } from "./screens/auth/ResetPassword";
import { RoleOnboarding } from "./screens/auth/RoleOnboarding";
import { RoleSelect } from "./screens/auth/RoleSelect";
import { Unauthorized } from "./screens/auth/Unauthorized";
import { VerifyEmail } from "./screens/auth/VerifyEmail";
import { BuyerBids } from "./screens/buyer/BuyerBids";
import { BuyerHome } from "./screens/buyer/BuyerHome";
import { BuyerLotDetails } from "./screens/buyer/BuyerLotDetails";
import { BuyerMarket } from "./screens/buyer/BuyerMarket";
import {
  BuyerMarketFiltersScreen,
  CompareLotsScreen,
  SavedLotsScreen,
  SuppliersScreen,
} from "./screens/buyer/BuyerModules";
import {
  AddHarvest,
  AddCrop,
  CropManagement,
  FarmFormScreen,
  FarmDetails,
  FarmManagement,
  HarvestManagement,
} from "./screens/farmer/FarmerFarmCrops";
import { FarmerBids } from "./screens/farmer/FarmerBids";
import { FarmerHome } from "./screens/farmer/FarmerHome";
import { FarmerLotDetails } from "./screens/farmer/FarmerLotDetails";
import { FarmerLots } from "./screens/farmer/FarmerLots";
import {
  AIGradePreview,
  MoistureRecords,
  QualityReports,
} from "./screens/farmer/FarmerQuality";
import { FarmerStorage } from "./screens/farmer/FarmerStorage";
import {
  AggregationDashboardScreen,
  AggregationDetailsScreen,
  AggregationListScreen,
  ConsolidatedLotDetailsScreen,
  FarmerDirectoryScreen,
  FpoFarmsScreen,
  FpoMemberDetailsScreen,
  FpoRevenueScreen,
  NewAggregationScreen,
  QualityManagementScreen,
} from "./screens/fpo/FpoModules";
import { FpoBids } from "./screens/fpo/FpoBids";
import { FpoHome } from "./screens/fpo/FpoHome";
import { FpoLots } from "./screens/fpo/FpoLots";
import { FpoMembers } from "./screens/fpo/FpoMembers";
import {
  BuyerDiscoveryScreen,
  BuyerDetailsScreen,
} from "./screens/shared/BuyerDiscovery";
import {
  InvoiceDetailsScreen,
  InvoicesScreen,
  PaymentsOverviewScreen,
  TransactionsScreen,
} from "./screens/shared/FinanceScreens";
import { LotPassportScreen } from "./screens/shared/LotPassportScreen";
import {
  BidDetailsScreen,
  NegotiationDetailScreen,
  NegotiationListScreen,
} from "./screens/shared/NegotiationScreens";
import { NotificationsScreen } from "./screens/shared/NotificationsScreen";
import { DeliveryConfirmationsScreen, OrderTrackingScreen } from "./screens/shared/OrderExtras";
import { OrganizationScreen } from "./screens/shared/OrganizationScreen";
import { ReportsScreen } from "./screens/shared/ReportsScreen";
import {
  BuyerRequirementsScreen,
  CreateRequirementScreen,
  RequirementDetailsScreen,
  RequirementsListScreen,
} from "./screens/shared/RequirementScreens";
import { SettingsScreen } from "./screens/shared/SettingsScreen";
import {
  BookStorageScreen,
  BookingDetailsScreen,
  BookingsListScreen,
  FacilityDetailsScreen,
  StorageDiscoveryScreen,
} from "./screens/shared/StorageScreens";
import {
  TransportRequestsScreen,
  TransportTrackingScreen,
} from "./screens/shared/TransportScreens";
import { StorageBookings } from "./screens/storage/StorageBookings";
import { StorageFacilities } from "./screens/storage/StorageFacilities";
import { RevenueDashboardScreen } from "./screens/storage/StorageFinance";
import {
  AddFacilityScreen,
  AvailableCapacityScreen,
  CapacityManagementScreen,
  EditFacilityScreen,
  OccupancyAnalyticsScreen,
  SlotManagementScreen,
  StorageFacilityDetails,
  WarehouseLayoutScreen,
} from "./screens/storage/StorageFacilityModules";
import { StorageHome } from "./screens/storage/StorageHome";
import { StorageInventory } from "./screens/storage/StorageInventory";
import {
  ActiveStorageBookingsScreen,
  CheckInProduceScreen,
  HumidityRecordsScreen,
  InventoryDetailScreen,
  MaintenanceDetailScreen,
  MaintenanceNewScreen,
  MaintenanceScreen,
  SensorAlertsScreen,
  TemperatureRecordsScreen,
} from "./screens/storage/StorageOperations";
import { TransporterFleet } from "./screens/transporter/TransporterFleet";
import { TransporterHome } from "./screens/transporter/TransporterHome";
import { TransporterJobDetails } from "./screens/transporter/TransporterJobDetails";
import { TransporterJobs } from "./screens/transporter/TransporterJobs";
import { TransporterLoads } from "./screens/transporter/TransporterLoads";
import {
  AddDriverScreen,
  AddVehicleScreen,
  DeliveryScheduleScreen,
  DocumentsScreen,
  DriverDetailsScreen,
  DriverManagementScreen,
  EditVehicleScreen,
  LiveTripTrackingScreen,
  PickupScheduleScreen,
  ProofOfDeliveryListScreen,
  ProofOfDeliveryScreen,
  TransporterLoadDetails,
  TransporterOfferDetails,
  TransporterOffersScreen,
  TransporterPaymentDetails,
  TripHistoryScreen,
  VehicleDetailsScreen,
} from "./screens/transporter/TransporterModules";
import { AppProvider, useStore } from "./store/store";
import type { RoleKey } from "./types";

function RoleGate({ role, children }: { role: RoleKey; children: ReactNode }) {
  const { sessionAccount } = useStore();

  if (!sessionAccount) return <Navigate to="/login" replace />;
  if (!sessionAccount.verified) return <Navigate to="/verify-email" replace />;
  if (!sessionAccount.onboarded) return <Navigate to="/onboarding" replace />;
  if (sessionAccount.role !== role) return <Navigate to="/unauthorized" replace />;

  return <>{children}</>;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Auth & public */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/demo-login" element={<DemoLogin />} />
          <Route path="/role-select" element={<RoleSelect />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/onboarding" element={<RoleOnboarding />} />
          <Route path="/onboarding/profile" element={<ProfileSetup />} />
          <Route path="/logout" element={<Logout />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/404" element={<NotFound />} />

          {/* Farmer workspace */}
          <Route
            path="/farmer"
            element={
              <RoleGate role="farmer">
                <AppShell />
              </RoleGate>
            }
          >
            <Route index element={<FarmerHome />} />
            <Route path="farms" element={<FarmManagement />} />
            <Route path="farms/new" element={<FarmFormScreen mode="create" />} />
            <Route path="farms/:id" element={<FarmDetails />} />
            <Route path="farms/:id/edit" element={<FarmFormScreen mode="edit" />} />
            <Route path="crops" element={<CropManagement />} />
            <Route path="crops/new" element={<AddCrop />} />
            <Route path="harvests" element={<HarvestManagement />} />
            <Route path="harvests/new" element={<AddHarvest />} />
            <Route path="lots" element={<FarmerLots />} />
            <Route path="lots/:id" element={<FarmerLotDetails />} />
            <Route path="lots/:id/passport" element={<LotPassportScreen source="farmer" />} />
            <Route path="quality/grade-preview" element={<AIGradePreview />} />
            <Route path="quality/reports" element={<QualityReports />} />
            <Route path="quality/moisture" element={<MoistureRecords />} />
            <Route path="storage" element={<FarmerStorage />} />
            <Route path="storage/:id" element={<FacilityDetailsScreen basePath="/farmer" />} />
            <Route path="storage/:id/book" element={<BookStorageScreen basePath="/farmer" />} />
            <Route path="bookings" element={<BookingsListScreen basePath="/farmer" />} />
            <Route path="bookings/:id" element={<BookingDetailsScreen basePath="/farmer" />} />
            <Route path="buyers" element={<BuyerDiscoveryScreen basePath="/farmer" />} />
            <Route path="buyers/:id" element={<BuyerDetailsScreen basePath="/farmer" />} />
            <Route path="bids" element={<FarmerBids />} />
            <Route path="bids/:id" element={<BidDetailsScreen viewer="farmer" />} />
            <Route path="orders" element={<OrdersScreen />} />
            <Route path="orders/:id" element={<OrderDetails />} />
            <Route path="transport" element={<TransportRequestsScreen basePath="/farmer" />} />
            <Route path="transport/:id" element={<TransportTrackingScreen basePath="/farmer" />} />
            <Route path="payments" element={<PaymentsOverviewScreen />} />
            <Route path="transactions" element={<TransactionsScreen />} />
            <Route path="invoices" element={<InvoicesScreen />} />
            <Route path="invoices/:id" element={<InvoiceDetailsScreen />} />
            <Route path="notifications" element={<NotificationsScreen />} />
            <Route path="settings" element={<SettingsScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
            <Route path="menu" element={<MenuScreen />} />
            <Route path="*" element={<Navigate to="/farmer" replace />} />
          </Route>

          {/* Buyer workspace */}
          <Route
            path="/buyer"
            element={
              <RoleGate role="buyer">
                <AppShell />
              </RoleGate>
            }
          >
            <Route index element={<BuyerHome />} />
            <Route path="market" element={<BuyerMarket />} />
            <Route path="market/filters" element={<BuyerMarketFiltersScreen />} />
            <Route path="compare" element={<CompareLotsScreen />} />
            <Route path="lots/:id" element={<BuyerLotDetails />} />
            <Route path="saved" element={<SavedLotsScreen />} />
            <Route path="suppliers" element={<SuppliersScreen />} />
            <Route path="organization" element={<OrganizationScreen kind="buyer" />} />
            <Route path="requirements" element={<RequirementsListScreen />} />
            <Route path="requirements/new" element={<CreateRequirementScreen />} />
            <Route path="requirements/:id" element={<RequirementDetailsScreen />} />
            <Route path="bids" element={<BuyerBids />} />
            <Route path="bids/:id" element={<BidDetailsScreen viewer="buyer" />} />
            <Route path="negotiations" element={<NegotiationListScreen role="buyer" />} />
            <Route path="negotiations/:id" element={<NegotiationDetailScreen role="buyer" />} />
            <Route path="orders" element={<OrdersScreen />} />
            <Route path="orders/:id" element={<OrderDetails />} />
            <Route path="orders/:id/tracking" element={<OrderTrackingScreen />} />
            <Route path="transport" element={<TransportRequestsScreen basePath="/buyer" />} />
            <Route path="transport/:id" element={<TransportTrackingScreen basePath="/buyer" />} />
            <Route path="deliveries" element={<DeliveryConfirmationsScreen />} />
            <Route path="invoices" element={<InvoicesScreen />} />
            <Route path="invoices/:id" element={<InvoiceDetailsScreen />} />
            <Route path="payments" element={<PaymentsOverviewScreen />} />
            <Route path="transactions" element={<TransactionsScreen />} />
            <Route path="analytics" element={<ReportsScreen variant="buyer" />} />
            <Route path="notifications" element={<NotificationsScreen />} />
            <Route path="settings" element={<SettingsScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
            <Route path="menu" element={<MenuScreen />} />
            <Route path="*" element={<Navigate to="/buyer" replace />} />
          </Route>

          {/* Transporter workspace */}
          <Route
            path="/transporter"
            element={
              <RoleGate role="transporter">
                <AppShell />
              </RoleGate>
            }
          >
            <Route index element={<TransporterHome />} />
            <Route path="loads" element={<TransporterLoads />} />
            <Route path="loads/:id" element={<TransporterLoadDetails />} />
            <Route path="offers" element={<TransporterOffersScreen />} />
            <Route path="offers/:id" element={<TransporterOfferDetails />} />
            <Route path="jobs" element={<TransporterJobs />} />
            <Route path="jobs/:id" element={<TransporterJobDetails />} />
            <Route path="pickups" element={<PickupScheduleScreen />} />
            <Route path="deliveries" element={<DeliveryScheduleScreen />} />
            <Route path="tracking/:id" element={<LiveTripTrackingScreen />} />
            <Route path="pod" element={<ProofOfDeliveryListScreen />} />
            <Route path="pod/:id" element={<ProofOfDeliveryScreen />} />
            <Route path="history" element={<TripHistoryScreen />} />
            <Route path="fleet" element={<TransporterFleet />} />
            <Route path="fleet/new" element={<AddVehicleScreen />} />
            <Route path="fleet/:id" element={<VehicleDetailsScreen />} />
            <Route path="fleet/:id/edit" element={<EditVehicleScreen />} />
            <Route path="drivers" element={<DriverManagementScreen />} />
            <Route path="drivers/new" element={<AddDriverScreen />} />
            <Route path="drivers/:id" element={<DriverDetailsScreen />} />
            <Route path="documents" element={<DocumentsScreen />} />
            <Route path="payments" element={<PaymentsOverviewScreen />} />
            <Route path="payments/:id" element={<TransporterPaymentDetails />} />
            <Route path="reports" element={<ReportsScreen variant="transporter" />} />
            <Route path="notifications" element={<NotificationsScreen />} />
            <Route path="settings" element={<SettingsScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
            <Route path="menu" element={<MenuScreen />} />
            <Route path="*" element={<Navigate to="/transporter" replace />} />
          </Route>

          {/* Storage owner workspace */}
          <Route
            path="/storage"
            element={
              <RoleGate role="storage">
                <AppShell />
              </RoleGate>
            }
          >
            <Route index element={<StorageHome />} />
            <Route path="facilities" element={<StorageFacilities />} />
            <Route path="facilities/new" element={<AddFacilityScreen />} />
            <Route path="facilities/:id" element={<StorageFacilityDetails />} />
            <Route path="facilities/:id/edit" element={<EditFacilityScreen />} />
            <Route path="facilities/:id/layout" element={<WarehouseLayoutScreen />} />
            <Route path="capacity" element={<CapacityManagementScreen />} />
            <Route path="capacity/available" element={<AvailableCapacityScreen />} />
            <Route path="occupancy" element={<OccupancyAnalyticsScreen />} />
            <Route path="slots" element={<SlotManagementScreen />} />
            <Route path="bookings" element={<StorageBookings />} />
            <Route path="bookings/active" element={<ActiveStorageBookingsScreen />} />
            <Route path="bookings/:id" element={<BookingDetailsScreen basePath="/storage" />} />
            <Route path="inventory" element={<StorageInventory />} />
            <Route path="inventory/:id" element={<InventoryDetailScreen />} />
            <Route path="check-in" element={<CheckInProduceScreen />} />
            <Route path="temperature" element={<TemperatureRecordsScreen />} />
            <Route path="humidity" element={<HumidityRecordsScreen />} />
            <Route path="maintenance" element={<MaintenanceScreen />} />
            <Route path="maintenance/new" element={<MaintenanceNewScreen />} />
            <Route path="maintenance/:id" element={<MaintenanceDetailScreen />} />
            <Route path="alerts" element={<SensorAlertsScreen />} />
            <Route path="revenue" element={<RevenueDashboardScreen />} />
            <Route path="analytics" element={<ReportsScreen variant="storage" />} />
            <Route path="payments" element={<PaymentsOverviewScreen />} />
            <Route path="invoices" element={<InvoicesScreen />} />
            <Route path="invoices/:id" element={<InvoiceDetailsScreen />} />
            <Route path="transactions" element={<TransactionsScreen />} />
            <Route path="notifications" element={<NotificationsScreen />} />
            <Route path="settings" element={<SettingsScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
            <Route path="menu" element={<MenuScreen />} />
            <Route path="*" element={<Navigate to="/storage" replace />} />
          </Route>

          {/* FPO workspace */}
          <Route
            path="/fpo"
            element={
              <RoleGate role="fpo">
                <AppShell />
              </RoleGate>
            }
          >
            <Route index element={<FpoHome />} />
            <Route path="organization" element={<OrganizationScreen kind="fpo" />} />
            <Route path="members" element={<FpoMembers />} />
            <Route path="members/:id" element={<FpoMemberDetailsScreen />} />
            <Route path="directory" element={<FarmerDirectoryScreen />} />
            <Route path="farms" element={<FpoFarmsScreen />} />
            <Route path="aggregation" element={<AggregationListScreen />} />
            <Route path="aggregation/new" element={<NewAggregationScreen />} />
            <Route path="aggregation/dashboard" element={<AggregationDashboardScreen />} />
            <Route path="aggregation/:id" element={<AggregationDetailsScreen />} />
            <Route path="quality" element={<QualityManagementScreen />} />
            <Route path="lots" element={<FpoLots />} />
            <Route path="lots/:id" element={<ConsolidatedLotDetailsScreen />} />
            <Route path="lots/:id/passport" element={<LotPassportScreen source="fpo" />} />
            <Route path="buyers" element={<BuyerDiscoveryScreen basePath="/fpo" />} />
            <Route path="buyers/:id" element={<BuyerDetailsScreen basePath="/fpo" />} />
            <Route path="requirements" element={<BuyerRequirementsScreen />} />
            <Route path="negotiations" element={<NegotiationListScreen role="fpo" />} />
            <Route path="negotiations/:id" element={<NegotiationDetailScreen role="fpo" />} />
            <Route path="bids" element={<FpoBids />} />
            <Route path="bids/:id" element={<BidDetailsScreen viewer="fpo" />} />
            <Route path="orders" element={<OrdersScreen />} />
            <Route path="orders/:id" element={<OrderDetails />} />
            <Route path="storage" element={<StorageDiscoveryScreen basePath="/fpo" />} />
            <Route path="storage/:id/book" element={<BookStorageScreen basePath="/fpo" />} />
            <Route path="bookings" element={<BookingsListScreen basePath="/fpo" />} />
            <Route path="bookings/:id" element={<BookingDetailsScreen basePath="/fpo" />} />
            <Route path="transport" element={<TransportRequestsScreen basePath="/fpo" />} />
            <Route path="transport/:id" element={<TransportTrackingScreen basePath="/fpo" />} />
            <Route path="analytics" element={<ReportsScreen variant="fpo" />} />
            <Route path="revenue" element={<FpoRevenueScreen />} />
            <Route path="notifications" element={<NotificationsScreen />} />
            <Route path="settings" element={<SettingsScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
            <Route path="menu" element={<MenuScreen />} />
            <Route path="*" element={<Navigate to="/fpo" replace />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
