export type RoleKey = "farmer" | "buyer" | "transporter" | "storage" | "fpo";

export type CropKey =
  | "wheat"
  | "rice"
  | "mustard"
  | "potato"
  | "onion"
  | "tomato"
  | "maize"
  | "sugarcane";

export type Grade = "A+" | "A" | "B" | "C";
export type LotStatus = "ready" | "in_storage" | "listed" | "sold";

export interface CropMeta {
  key: CropKey;
  label: string;
  variety: string;
  msp: number;
}

export interface ProduceLot {
  id: string;
  crop: CropKey;
  variety: string;
  qtyQuintal: number;
  grade: Grade;
  moisturePct: number;
  pricePerQuintal: number;
  village: string;
  district: string;
  ownerName: string;
  ownerType: "farmer" | "fpo";
  verified: boolean;
  status: LotStatus;
  harvestDate: string;
  storageName?: string;
  mine?: boolean;
}

export interface Chamber {
  id: string;
  name: string;
  tempC: number;
  occupiedQuintal: number;
  capacityQuintal: number;
}

export interface StorageFacility {
  id: string;
  name: string;
  address: string;
  district: string;
  distanceKm: number;
  tempRange: string;
  availableQuintal: number;
  totalQuintal: number;
  ratePerQuintalMonth: number;
  rating: number;
  crops: CropKey[];
  chambers: Chamber[];
  mine?: boolean;
}

export type BookingStatus = "pending" | "active" | "declined" | "completed";

export interface Booking {
  id: string;
  facilityId: string;
  facilityName: string;
  lotId?: string;
  crop: CropKey;
  qtyQuintal: number;
  fromDate: string;
  toDate: string;
  status: BookingStatus;
  amount: number;
  requestedBy: string;
  createdAt: string;
  mine?: boolean;
}

export type BidStatus = "pending" | "countered" | "accepted" | "declined";

export interface BidMessage {
  from: "me" | "them";
  text: string;
  price?: number;
  time: string;
}

export interface Bid {
  id: string;
  lotId: string;
  crop: CropKey;
  qtyQuintal: number;
  pricePerQuintal: number;
  buyerName: string;
  buyerOrg: string;
  location: string;
  status: BidStatus;
  message: string;
  time: string;
  counterPrice?: number;
  myBid?: boolean;
  thread?: BidMessage[];
}

export interface OrderStep {
  label: string;
  note: string;
  done: boolean;
}

export type OrderStatus = "confirmed" | "in_transit" | "delivered";

export interface Order {
  id: string;
  crop: CropKey;
  qtyQuintal: number;
  pricePerQuintal: number;
  buyerOrg: string;
  farmerName: string;
  status: OrderStatus;
  eta: string;
  progress: number;
  steps: OrderStep[];
}

export type LoadStatus = "open" | "quoted" | "accepted" | "in_transit" | "delivered";

export interface LoadMilestone {
  label: string;
  time: string;
  done: boolean;
}

export interface TransportLoad {
  id: string;
  crop: CropKey;
  qtyQuintal: number;
  from: string;
  to: string;
  distanceKm: number;
  payout: number;
  pickupDate: string;
  status: LoadStatus;
  quote?: number;
  progress?: number;
  vehicle?: string;
  milestones?: LoadMilestone[];
  pod?: {
    receiverName: string;
    deliveredQty: number;
    condition: "Good" | "Damaged" | "Short";
    notes: string;
    signedAt: string;
  };
}

export interface Vehicle {
  id: string;
  number: string;
  model: string;
  capacityQuintal: number;
  status: "available" | "on_trip" | "maintenance";
}

export interface Member {
  id: string;
  name: string;
  village: string;
  primaryCrop: CropKey;
  contributionQuintal: number;
  grade: Grade;
  active: boolean;
}

export interface ConsolidatedLot {
  id: string;
  crop: CropKey;
  variety: string;
  qtyQuintal: number;
  farmers: number;
  grade: Grade;
  pricePerQuintal: number;
  status: LotStatus;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  tone: "info" | "success" | "warning" | "accent";
  read: boolean;
  role: RoleKey | "all";
}

export interface RoleProfile {
  role: RoleKey;
  label: string;
  person: string;
  org: string;
  place: string;
  blurb: string;
}

export interface PricingRow {
  id: string;
  label: string;
  rate: number;
  unit: string;
}

/* ----------------------------- Farm & crop records ---------------------------- */

export type Irrigation = "Canal" | "Borewell" | "Rainfed" | "Drip";
export type Season = "Rabi" | "Kharif" | "Zaid";
export type CropStage = "Sown" | "Growing" | "Flowering" | "Ready";

export interface Farm {
  id: string;
  name: string;
  khasraNo: string;
  village: string;
  district: string;
  areaAcres: number;
  soilType: string;
  irrigation: Irrigation;
  crops: CropKey[];
  ownerName: string;
  createdAt: string;
}

export interface CropRecord {
  id: string;
  farmId: string;
  crop: CropKey;
  variety: string;
  season: Season;
  areaAcres: number;
  sownDate: string;
  expectedHarvestDate: string;
  stage: CropStage;
  expectedQtyQuintal: number;
  status: "active" | "harvested";
}

export interface HarvestRecord {
  id: string;
  farmId: string;
  crop: CropKey;
  variety: string;
  harvestDate: string;
  qtyQuintal: number;
  moisturePct: number;
  grade: Grade;
  method: "Manual" | "Combine";
  disposition: "In storage" | "Listed" | "Sold" | "At farm";
  lotId?: string;
  notes?: string;
}

export interface QualityReport {
  id: string;
  lotId: string;
  crop: CropKey;
  variety: string;
  grade: Grade;
  moisturePct: number;
  foreignMatterPct: number;
  proteinPct?: number;
  testDate: string;
  lab: string;
  status: "passed" | "review" | "failed";
  inspector: string;
  notes?: string;
}

export interface MoistureRecord {
  id: string;
  lotId: string;
  crop: CropKey;
  location: string;
  moisturePct: number;
  standardPct: number;
  weightQuintal: number;
  recordedAt: string;
  device: string;
  status: "ok" | "high" | "low";
}

/* ---------------------------------- Buyers --------------------------------- */

export type BuyerType = "Miller" | "Exporter" | "Retail Chain" | "Processor" | "Trader";

export interface BuyerOrgProfile {
  id: string;
  name: string;
  type: BuyerType;
  contactPerson: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  gstin: string;
  gstVerified: boolean;
  rating: number;
  since: string;
  categories: CropKey[];
  monthlyNeedQuintal: number;
  paymentTerms: string;
  about: string;
  preferredBuyer?: boolean;
}

export type RequirementStatus = "open" | "in_negotiation" | "fulfilled" | "closed";

export interface Requirement {
  id: string;
  title: string;
  crop: CropKey;
  variety: string;
  grade: Grade;
  qtyQuintal: number;
  maxPricePerQuintal: number;
  moistureMaxPct: number;
  deliveryBy: string;
  deliveryLocation: string;
  status: RequirementStatus;
  bidsCount: number;
  createdAt: string;
  org: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  name: string;
  type: "Farmer" | "FPO" | "Trader";
  place: string;
  crops: CropKey[];
  rating: number;
  verified: boolean;
  lotsSupplied: number;
  onTimePct: number;
  phone: string;
}

/* -------------------------------- Transport -------------------------------- */

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenceNo: string;
  licenceExpiry: string;
  experienceYears: number;
  vehicleId?: string;
  status: "available" | "on_trip" | "off_duty";
  rating: number;
  trips: number;
  joinedOn: string;
}

export type TransportRequestStatus = "open" | "assigned" | "in_transit" | "delivered" | "cancelled";

export interface TransportRequest {
  id: string;
  crop: CropKey;
  qtyQuintal: number;
  pickup: string;
  drop: string;
  distanceKm: number;
  pickupDate: string;
  deliveryDate: string;
  vehicleType: "Truck" | "Container" | "Tempo" | "Reefer";
  budget: number;
  status: TransportRequestStatus;
  requestedBy: string;
  requestedByRole: RoleKey;
  loadId?: string;
  progress?: number;
  driverName?: string;
  vehicleNumber?: string;
  milestones?: LoadMilestone[];
  mine?: boolean;
}

export interface TransportOffer {
  id: string;
  requestId: string;
  transporter: string;
  vehicleNumber: string;
  amount: number;
  etaHours: number;
  note?: string;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
}

/* --------------------------------- Storage --------------------------------- */

export interface WarehouseSlot {
  id: string;
  facilityId: string;
  chamber: string;
  code: string;
  capacityQuintal: number;
  occupiedQuintal: number;
  crop?: CropKey;
  status: "occupied" | "available" | "maintenance";
  tempC: number;
}

export interface InventoryItem {
  id: string;
  lotId: string;
  facilityId: string;
  facilityName: string;
  chamber: string;
  crop: CropKey;
  qtyQuintal: number;
  owner: string;
  sinceDate: string;
  daysLeft: number;
  tempC: number;
  humidity: number;
  status: "stored" | "checked_out" | "released";
}

export interface SensorReading {
  id: string;
  facilityId: string;
  chamber: string;
  tempC: number;
  humidity: number;
  recordedAt: string;
  status: "ok" | "alert";
}

export interface MaintenanceTask {
  id: string;
  facilityId: string;
  chamber: string;
  title: string;
  category: "Repair" | "Inspection" | "Cleaning" | "Calibration";
  priority: "low" | "medium" | "high";
  status: "open" | "in_progress" | "done";
  dueDate: string;
  assignee: string;
  notes?: string;
}

export interface TransportDocument {
  id: string;
  title: string;
  owner: string;
  number: string;
  expiresOn: string;
  status: "valid" | "expiring" | "expired";
}

/* --------------------------------- Finance --------------------------------- */

export interface Payment {
  id: string;
  role: RoleKey;
  party: string;
  direction: "incoming" | "outgoing";
  amount: number;
  method: "Escrow" | "UPI" | "NEFT" | "Wallet";
  status: "paid" | "pending" | "processing" | "failed";
  reference: string;
  orderId?: string;
  invoiceId?: string;
  dueDate: string;
  paidOn?: string;
  note: string;
}

export interface Transaction {
  id: string;
  role: RoleKey;
  date: string;
  description: string;
  reference: string;
  direction: "credit" | "debit";
  amount: number;
  balance: number;
  status: "completed" | "pending";
}

export interface InvoiceLine {
  description: string;
  qty: number;
  unit: string;
  rate: number;
}

export interface Invoice {
  id: string;
  role: RoleKey;
  number: string;
  party: string;
  partyGstin?: string;
  issuedOn: string;
  dueDate: string;
  lines: InvoiceLine[];
  taxPct: number;
  status: "paid" | "pending" | "overdue" | "draft";
  orderId?: string;
  notes?: string;
}

/* ----------------------------------- FPO ----------------------------------- */

export interface FpoProfile {
  id: string;
  name: string;
  registrationNo: string;
  ceo: string;
  foundedOn: string;
  address: string;
  district: string;
  state: string;
  memberCount: number;
  villages: string[];
  crops: CropKey[];
  phone: string;
  email: string;
  bankName: string;
  accountLast4: string;
  ifsc: string;
  godownCapacityQuintal: number;
  about: string;
}

export interface AggregationContributor {
  memberId: string;
  memberName: string;
  qtyQuintal: number;
  grade: Grade;
}

export interface Aggregation {
  id: string;
  name: string;
  crop: CropKey;
  variety: string;
  targetQuintal: number;
  aggregatedQuintal: number;
  status: "collecting" | "quality_check" | "ready" | "listed" | "sold";
  startDate: string;
  closeDate: string;
  pricePerQuintal: number;
  contributors: AggregationContributor[];
  lotId?: string;
}

export interface QualityCheck {
  id: string;
  crop: CropKey;
  variety: string;
  source: string;
  grade: Grade;
  moisturePct: number;
  foreignMatterPct: number;
  status: "pending" | "passed" | "rejected";
  inspector: string;
  date: string;
  notes?: string;
}

/* -------------------------------- Settings --------------------------------- */

export interface UserSettings {
  language: "English" | "हिन्दी";
  businessName: string;
  contactPhone: string;
  gstin: string;
  address: string;
  bankAccount: string;
  ifsc: string;
  upiId: string;
  emailAlerts: boolean;
  smsAlerts: boolean;
  pushAlerts: boolean;
  priceAlerts: boolean;
  bidAlerts: boolean;
  weeklyDigest: boolean;
  twoFactor: boolean;
}

/* ---------------------------------- Auth ----------------------------------- */

export interface Account {
  id: string;
  name: string;
  email: string;
  username?: string;
  loginId?: string;
  password: string;
  role: RoleKey;
  org: string;
  place: string;
  phone: string;
  verified: boolean;
  onboarded: boolean;
  createdAt: string;
}
