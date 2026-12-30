export const NOW = new Date("2026-12-28T09:30:00+05:30");

export type KycStatus = "Verified" | "Pending" | "In Review" | "Rejected";
export type AccountStatus = "Active" | "Pending" | "Suspended";

export type Farmer = {
  id: string;
  name: string;
  mobile: string;
  email: string;
  village: string;
  district: string;
  state: string;
  registeredOn: string;
  kyc: KycStatus;
  account: AccountStatus;
  landAcres: number;
  irrigation: "Drip" | "Sprinkler" | "Canal" | "Rain-fed" | "Borewell";
  crops: string[];
  fpoId?: string;
  bank: string;
  language: string;
};

export type Buyer = {
  id: string;
  company: string;
  contactPerson: string;
  phone: string;
  email: string;
  businessType: "Trader" | "Processor" | "Exporter" | "Retail Chain" | "Cooperative";
  city: string;
  state: string;
  registeredOn: string;
  kyc: KycStatus;
  account: AccountStatus;
  interests: string[];
  creditDays: number;
};

export type StorageOwner = {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  registeredOn: string;
  verified: KycStatus;
  account: AccountStatus;
  gstin: string;
};

export type Facility = {
  id: string;
  ownerId: string;
  name: string;
  city: string;
  state: string;
  type: "Cold Storage" | "Controlled Atmosphere" | "Ambient Warehouse" | "Ripening Chamber";
  totalMt: number;
  occupiedMt: number;
  tempMonitoring: "Online" | "Offline" | "Alert";
  verification: KycStatus;
  maintenance: "Operational" | "Under Maintenance";
  chamberCount: number;
  established: number;
};

export type Chamber = {
  id: string;
  facilityId: string;
  name: string;
  crop: string;
  capacityMt: number;
  occupiedMt: number;
  temperatureC: number;
  targetC: number;
  status: "In Use" | "Vacant" | "Maintenance";
};

export type Transporter = {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  registeredOn: string;
  verified: KycStatus;
  account: AccountStatus;
  operatingIn: string[];
};

export type Vehicle = {
  id: string;
  transporterId: string;
  regNo: string;
  category: "Reefer Truck" | "32ft MXL" | "14ft Truck" | "Pickup" | "Container";
  capacityMt: number;
  status: "Available" | "On Trip" | "Maintenance";
  driverId: string;
  maintenance: "Up to date" | "Service due";
  lastService: string;
};

export type Driver = {
  id: string;
  transporterId: string;
  name: string;
  phone: string;
  licenseNo: string;
  experienceYears: number;
  rating: number;
  status: "On Duty" | "Available" | "Off Duty";
};

export type Fpo = {
  id: string;
  name: string;
  regNo: string;
  district: string;
  state: string;
  contactPerson: string;
  phone: string;
  email: string;
  members: number;
  registeredOn: string;
  verified: KycStatus;
  account: AccountStatus;
  turnover: number;
  crops: string[];
};

export type LotStatus =
  "Created" | "Verified" | "Available" | "Reserved" | "Stored" | "Sold" | "Completed";

export type ProduceLot = {
  id: string;
  farmerId: string;
  crop: string;
  category: "Vegetable" | "Fruit" | "Grain" | "Pulse" | "Spice";
  qty: number;
  grade: "A" | "B" | "C";
  moisture: number;
  harvestDate: string;
  expectedPrice: number;
  status: LotStatus;
  verification: "Verified" | "Pending" | "Rejected";
  createdAt: string;
  facilityId?: string;
};

export type BookingStatus = "Pending" | "Confirmed" | "Active" | "Completed" | "Cancelled";

export type Booking = {
  id: string;
  farmerId: string;
  lotId: string;
  facilityId: string;
  chamber: string;
  crop: string;
  qty: number;
  startDate: string;
  endDate: string;
  amount: number;
  status: BookingStatus;
  createdAt: string;
};

export type Order = {
  id: string;
  buyerId: string;
  sellerType: "Farmer" | "FPO";
  sellerId: string;
  crop: string;
  qty: number;
  rate: number;
  value: number;
  date: string;
  payment: "Paid" | "Pending" | "Failed" | "Refunded";
  fulfilment: "Processing" | "Dispatched" | "In Transit" | "Delivered" | "Cancelled";
  destination: string;
};

export type TransportStatus = "Assigned" | "Picked Up" | "In Transit" | "Delivered" | "Delayed";

export type Transport = {
  id: string;
  orderId: string;
  transporterId: string;
  vehicleId: string;
  driverId: string;
  pickup: string;
  delivery: string;
  pickupDate: string;
  eta: string;
  status: TransportStatus;
  progress: number;
  distanceKm: number;
  lastCheckpoint: string;
};

export type Transaction = {
  id: string;
  userId: string;
  userName: string;
  role: "Farmer" | "Buyer" | "Storage Owner" | "Transporter" | "FPO";
  type:
    | "Order Settlement"
    | "Storage Fee"
    | "Transport Fee"
    | "Platform Commission"
    | "Payout"
    | "Refund";
  amount: number;
  method: "UPI" | "NEFT" | "Wallet" | "Card";
  date: string;
  status: "Success" | "Pending" | "Failed";
  refId: string;
};

export type DisputeStatus = "Open" | "Under Review" | "Escalated" | "Resolved";

export type Dispute = {
  id: string;
  raisedBy: string;
  raisedByRole: string;
  against: string;
  againstRole: string;
  refType: "Order" | "Booking";
  refId: string;
  category: string;
  description: string;
  submitted: string;
  priority: "High" | "Medium" | "Low";
  status: DisputeStatus;
  evidence: { name: string; size: string }[];
  messages: {
    author: string;
    role: "Complainant" | "Respondent" | "Admin";
    at: string;
    text: string;
  }[];
  remarks: string;
};

export type VerificationType =
  "Farmer KYC" | "Buyer KYC" | "Storage Owner" | "Transporter" | "FPO" | "Storage Facility";

export type VerificationRequest = {
  id: string;
  type: VerificationType;
  entityId: string;
  applicant: string;
  meta: string;
  submittedAt: string;
  status: "Pending" | "Approved" | "Rejected";
  docs: { name: string; status: "Verified" | "Pending" | "Rejected" | "Tampered" }[];
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
};

export type NotificationType =
  "Registration" | "Verification" | "Booking" | "Order" | "Dispute" | "Payment" | "System";

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href?: string;
};

export type AuditLog = {
  id: string;
  admin: string;
  action: string;
  module: string;
  at: string;
  description: string;
  ip: string;
};

export type Settings = {
  profile: { name: string; email: string; phone: string; role: string; timezone: string };
  platform: {
    name: string;
    supportEmail: string;
    commissionPct: number;
    gstin: string;
    autoApproveLots: boolean;
    maintenanceMode: boolean;
  };
  notifications: Record<
    "kyc" | "bookings" | "orders" | "disputes" | "payments" | "digest",
    boolean
  >;
  security: { twoFactor: boolean; sessionMinutes: number; ipAllowlist: boolean };
  permissions: {
    role: string;
    approveKyc: boolean;
    payouts: boolean;
    disputes: boolean;
    exports: boolean;
  }[];
};

export type MarketPrice = {
  id: string;
  crop: string;
  category: string;
  mandi: string;
  state: string;
  minPrice: number;
  modalPrice: number;
  maxPrice: number;
  changePct: number;
  arrivals: number;
};

export type AdminData = {
  farmers: Farmer[];
  buyers: Buyer[];
  storageOwners: StorageOwner[];
  facilities: Facility[];
  chambers: Chamber[];
  transporters: Transporter[];
  vehicles: Vehicle[];
  drivers: Driver[];
  fpos: Fpo[];
  lots: ProduceLot[];
  bookings: Booking[];
  orders: Order[];
  transports: Transport[];
  transactions: Transaction[];
  disputes: Dispute[];
  verifications: VerificationRequest[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  market: MarketPrice[];
  settings: Settings;
};

/* ------------------------------------------------------------------ */
/* Deterministic generation helpers                                    */
/* ------------------------------------------------------------------ */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = makeRng(20261228);
const between = (min: number, max: number) => min + rng() * (max - min);
const int = (min: number, max: number) => Math.floor(between(min, max + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const chance = (p: number) => rng() < p;

function dateAgo(days: number, jitterHours = 0) {
  const d = new Date(NOW.getTime() - days * 86400000 - jitterHours * 3600000);
  return d.toISOString().slice(0, 10);
}
function timeAgo(days: number, extraHours = 0) {
  return new Date(NOW.getTime() - days * 86400000 - extraHours * 3600000).toISOString();
}
const pad = (n: number, len = 2) => String(n).padStart(len, "0");
const phone = (seed: number) =>
  `+91 9${String(10000000 + ((seed * 2654435) % 89999999)).slice(0, 9)}`;

/* ------------------------------------------------------------------ */
/* Reference lists                                                     */
/* ------------------------------------------------------------------ */

export const CROPS = [
  { name: "Tomato", category: "Vegetable", base: 1450 },
  { name: "Hybrid Potato", category: "Vegetable", base: 1180 },
  { name: "Onion", category: "Vegetable", base: 1650 },
  { name: "Green Chilli", category: "Vegetable", base: 2300 },
  { name: "Cauliflower", category: "Vegetable", base: 1250 },
  { name: "Grapes", category: "Fruit", base: 5400 },
  { name: "Pomegranate", category: "Fruit", base: 6800 },
  { name: "Alphonso Mango", category: "Fruit", base: 7200 },
  { name: "Banana", category: "Fruit", base: 1850 },
  { name: "Basmati Rice", category: "Grain", base: 3850 },
  { name: "Wheat", category: "Grain", base: 2350 },
  { name: "Soybean", category: "Pulse", base: 4250 },
  { name: "Tur Dal", category: "Pulse", base: 6100 },
  { name: "Turmeric", category: "Spice", base: 7900 },
] as const;

export const CROP_CATEGORIES = ["Vegetable", "Fruit", "Grain", "Pulse", "Spice"] as const;

const DISTRICT_VILLAGES = [
  {
    district: "Nashik",
    state: "Maharashtra",
    villages: ["Sinnar", "Niphad", "Dindori", "Yeola", "Kalwan"],
  },
  { district: "Pune", state: "Maharashtra", villages: ["Junnar", "Baramati", "Indapur", "Shirur"] },
  { district: "Solapur", state: "Maharashtra", villages: ["Pandharpur", "Karmala", "Mangalwedha"] },
  {
    district: "Belagavi",
    state: "Karnataka",
    villages: ["Gokak", "Chikkodi", "Ramdurg", "Bailhongal"],
  },
  { district: "Kalaburagi", state: "Karnataka", villages: ["Aland", "Afzalpur", "Chittapur"] },
  {
    district: "Indore",
    state: "Madhya Pradesh",
    villages: ["Depalpur", "Sanwer", "Hatod", "Mhow"],
  },
  { district: "Ujjain", state: "Madhya Pradesh", villages: ["Barnagar", "Tarana", "Khachrod"] },
  {
    district: "Lucknow",
    state: "Uttar Pradesh",
    villages: ["Malihabad", "Mohanlalganj", "Bakshi Ka Talab"],
  },
  { district: "Bareilly", state: "Uttar Pradesh", villages: ["Aonla", "Baheri", "Faridpur"] },
  { district: "Ludhiana", state: "Punjab", villages: ["Jagraon", "Raikot", "Khanna", "Samrala"] },
  { district: "Rajkot", state: "Gujarat", villages: ["Gondal", "Jetpur", "Dhoraji"] },
  { district: "Junagadh", state: "Gujarat", villages: ["Keshod", "Mangrol", "Manavadar"] },
  { district: "Kurnool", state: "Andhra Pradesh", villages: ["Adoni", "Nandyal", "Pattikonda"] },
  { district: "Nizamabad", state: "Telangana", villages: ["Bodhan", "Armoor", "Banswada"] },
  { district: "Nagaur", state: "Rajasthan", villages: ["Ladnun", "Merta", "Degana"] },
  { district: "Purba Bardhaman", state: "West Bengal", villages: ["Katwa", "Memari", "Kalna"] },
];

export const STATES = Array.from(new Set(DISTRICT_VILLAGES.map((d) => d.state))).sort();

const FIRST_M = [
  "Ramesh",
  "Suresh",
  "Mahesh",
  "Anil",
  "Sunil",
  "Rajesh",
  "Dinesh",
  "Prakash",
  "Vijay",
  "Ajay",
  "Sandeep",
  "Manoj",
  "Rahul",
  "Amit",
  "Nitin",
  "Ganesh",
  "Balu",
  "Kiran",
  "Arjun",
  "Ravi",
  "Deepak",
  "Sanjay",
  "Yogesh",
  "Pravin",
  "Ashok",
  "Sachin",
  "Vikas",
  "Naresh",
  "Omkar",
  "Tukaram",
];
const FIRST_F = [
  "Sunita",
  "Kavita",
  "Anita",
  "Savita",
  "Meena",
  "Rekha",
  "Shobha",
  "Laxmi",
  "Sushma",
  "Radha",
  "Vandana",
  "Manisha",
  "Sharda",
  "Asha",
  "Nirmala",
  "Pushpa",
  "Jyoti",
  "Kalpana",
];
const LAST = [
  "Patil",
  "Deshmukh",
  "Jadhav",
  "Shinde",
  "Kale",
  "Pawar",
  "More",
  "Bhosale",
  "Gaikwad",
  "Chavan",
  "Reddy",
  "Naidu",
  "Rao",
  "Gowda",
  "Hegde",
  "Patel",
  "Chauhan",
  "Singh",
  "Yadav",
  "Verma",
  "Sharma",
  "Gupta",
  "Kumar",
  "Das",
];
const BANK_SUFFIX = [
  "Sahakari Bank",
  "Gramin Bank",
  "SBI",
  "Bank of Maharashtra",
  "HDFC Bank",
  "Baroda UP Bank",
];
const LANGUAGES = [
  "Marathi",
  "Hindi",
  "Kannada",
  "Telugu",
  "Gujarati",
  "Punjabi",
  "Bengali",
  "English",
];

function personName(i: number) {
  const firstIdx = Math.floor(i / LAST.length) % FIRST_M.length;
  const last = LAST[(i * 7 + firstIdx) % LAST.length];
  const first = i % 3 === 0 ? FIRST_F[i % FIRST_F.length] : FIRST_M[firstIdx];
  return {
    first,
    last,
    full: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}`,
  };
}

const COMPANY_PREFIX = [
  "Shree",
  "Balaji",
  "Kisan",
  "Agro",
  "Fresh",
  "Narmada",
  "Sahyadri",
  "Gokul",
  "Anand",
  "Vardhman",
  "Jay",
  "Om",
  "Sagar",
  "Unnati",
  "Krishna",
  "Bhoomi",
  "Dharti",
  "Shivam",
  "Tirupati",
  "Ratnagiri",
];
const COMPANY_SUFFIX = [
  "Traders",
  "Agro Foods",
  "Fresh Produce",
  "Cold Chain",
  "Exports",
  "Enterprises",
  "Foods Pvt Ltd",
  "Distributors",
  "Wholesale Mart",
  "Foods & Beverages",
];

/* ------------------------------------------------------------------ */
/* FPOs                                                                */
/* ------------------------------------------------------------------ */

const FPO_COUNT = 24;
export const fpos: Fpo[] = Array.from({ length: FPO_COUNT }, (_, i) => {
  const loc = DISTRICT_VILLAGES[(i * 3) % DISTRICT_VILLAGES.length];
  const p = personName(500 + i);
  const verifiedRoll = i % 9;
  return {
    id: `CN-FP-${8000 + i}`,
    name: `${loc.district} ${["Kisan", "Krishi", "Sahyadri", "Bhoomi", "Unnati", "Gramin"][i % 6]} Producer Company Ltd.`,
    regNo: `FPO-${loc.state.slice(0, 2).toUpperCase()}-${1200 + i * 7}`,
    district: loc.district,
    state: loc.state,
    contactPerson: `${p.full}`,
    phone: phone(900 + i),
    email: `fpo${i + 1}@cropnest.in`,
    members: int(120, 1450),
    registeredOn: dateAgo(int(120, 1400)),
    verified:
      verifiedRoll === 0
        ? "Pending"
        : verifiedRoll === 1
          ? "In Review"
          : verifiedRoll === 2
            ? "Rejected"
            : "Verified",
    account: verifiedRoll === 2 ? "Suspended" : verifiedRoll === 0 ? "Pending" : "Active",
    turnover: int(48, 420) * 100000,
    crops: [pick(CROPS).name, pick(CROPS).name].filter((v, idx, a) => a.indexOf(v) === idx),
  };
});

/* ------------------------------------------------------------------ */
/* Farmers                                                             */
/* ------------------------------------------------------------------ */

const FARMER_COUNT = 220;
export const farmers: Farmer[] = Array.from({ length: FARMER_COUNT }, (_, i) => {
  const p = personName(i);
  const loc = DISTRICT_VILLAGES[(i * 5 + int(0, 2)) % DISTRICT_VILLAGES.length];
  const kycRoll = i % 17;
  const kyc: KycStatus =
    kycRoll === 0
      ? "In Review"
      : kycRoll === 1 || kycRoll === 2
        ? "Pending"
        : kycRoll === 3
          ? "Rejected"
          : "Verified";
  const account: AccountStatus =
    kyc === "Rejected"
      ? "Suspended"
      : kyc === "Pending" && i % 2 === 0
        ? "Pending"
        : i % 37 === 0
          ? "Suspended"
          : "Active";
  const crops = [pick(CROPS).name];
  if (chance(0.45)) {
    const second = pick(CROPS).name;
    if (second !== crops[0]) crops.push(second);
  }
  return {
    id: `CN-FR-${1000 + i}`,
    name: p.full,
    mobile: phone(i + 1),
    email: `${p.email}${i % 4 === 0 ? int(10, 99) : ""}@${pick(["gmail.com", "outlook.com", "yahoo.in", "cropnest.in"])}`,
    village: loc.villages[int(0, loc.villages.length - 1)],
    district: loc.district,
    state: loc.state,
    registeredOn: dateAgo(int(1, 900), int(0, 20)),
    kyc,
    account,
    landAcres: Number(between(1.2, 18.5).toFixed(1)),
    irrigation: pick(["Drip", "Sprinkler", "Canal", "Rain-fed", "Borewell"] as const),
    crops,
    fpoId: i % 3 === 0 ? fpos[i % FPO_COUNT].id : undefined,
    bank: `${loc.district} ${pick(BANK_SUFFIX)}`,
    language: pick(LANGUAGES),
  };
});

/* ------------------------------------------------------------------ */
/* Buyers                                                              */
/* ------------------------------------------------------------------ */

const BUYER_CITIES = [
  { city: "Mumbai", state: "Maharashtra" },
  { city: "Pune", state: "Maharashtra" },
  { city: "Bengaluru", state: "Karnataka" },
  { city: "Delhi", state: "Delhi NCR" },
  { city: "Ahmedabad", state: "Gujarat" },
  { city: "Hyderabad", state: "Telangana" },
  { city: "Indore", state: "Madhya Pradesh" },
  { city: "Kolkata", state: "West Bengal" },
  { city: "Ludhiana", state: "Punjab" },
  { city: "Jaipur", state: "Rajasthan" },
];

const BUYER_COUNT = 96;
export const buyers: Buyer[] = Array.from({ length: BUYER_COUNT }, (_, i) => {
  const loc = BUYER_CITIES[i % BUYER_CITIES.length];
  const p = personName(900 + i);
  const kycRoll = i % 13;
  const kyc: KycStatus =
    kycRoll === 0
      ? "In Review"
      : kycRoll === 1 || kycRoll === 2
        ? "Pending"
        : kycRoll === 3
          ? "Rejected"
          : "Verified";
  const account: AccountStatus =
    kyc === "Rejected"
      ? "Suspended"
      : kyc === "Pending"
        ? "Pending"
        : i % 29 === 0
          ? "Suspended"
          : "Active";
  return {
    id: `CN-BR-${2000 + i}`,
    company: `${COMPANY_PREFIX[i % COMPANY_PREFIX.length]} ${COMPANY_SUFFIX[(i + Math.floor(i / COMPANY_PREFIX.length) * 3) % COMPANY_SUFFIX.length]}`,
    contactPerson: p.full,
    phone: phone(i + 500),
    email: `buyer${i + 1}@${pick(["gmail.com", "outlook.com", "yahoo.in", "cropnest.in"])}`,
    businessType: pick(["Trader", "Processor", "Exporter", "Retail Chain", "Cooperative"] as const),
    city: loc.city,
    state: loc.state,
    registeredOn: dateAgo(int(1, 860), int(0, 18)),
    kyc,
    account,
    interests: [pick(CROPS).name, pick(CROPS).name].filter((v, idx, a) => a.indexOf(v) === idx),
    creditDays: pick([7, 15, 21, 30, 45]),
  };
});

/* ------------------------------------------------------------------ */
/* Storage owners, facilities and chambers                             */
/* ------------------------------------------------------------------ */

const STORAGE_COUNT = 48;
export const storageOwners: StorageOwner[] = Array.from({ length: STORAGE_COUNT }, (_, i) => {
  const loc = DISTRICT_VILLAGES[(i * 3 + 1) % DISTRICT_VILLAGES.length];
  const p = personName(1400 + i);
  const roll = i % 11;
  const verified: KycStatus =
    roll === 0 ? "In Review" : roll === 1 ? "Pending" : roll === 2 ? "Rejected" : "Verified";
  return {
    id: `CN-SO-${3000 + i}`,
    name: p.full,
    company: `${["Sahyadri", "Gokul", "Narmada", "Bhoomi", "Dharti", "Shree", "Vardhman", "Anand", "Siddhi", "Krushna", "Tirupati", "Godavari"][i % 12]} ${
      ["Cold Storage", "Cold Chain", "Warehousing", "Agri Logistics", "Storage Hub", "Frost Hub"][
        (i + Math.floor(i / 12)) % 6
      ]
    }`,
    phone: phone(i + 800),
    email: `storage${i + 1}@${pick(["gmail.com", "outlook.com", "cropnest.in"])}`,
    city: loc.district,
    state: loc.state,
    registeredOn: dateAgo(int(30, 1300), int(0, 12)),
    verified,
    account:
      verified === "Rejected"
        ? "Suspended"
        : verified === "Pending"
          ? "Pending"
          : i % 31 === 0
            ? "Suspended"
            : "Active",
    gstin: `27ABCDE${1000 + i}E1Z${i % 10}`,
  };
});

const FACILITY_TYPES = [
  "Cold Storage",
  "Controlled Atmosphere",
  "Ambient Warehouse",
  "Ripening Chamber",
] as const;
const FACILITY_COUNT = 84;
export const facilities: Facility[] = Array.from({ length: FACILITY_COUNT }, (_, i) => {
  const owner = storageOwners[i % STORAGE_COUNT];
  const totalMt = int(20, 140) * 100;
  const ratio = between(0.36, 0.95);
  const verifyRoll = i % 8;
  return {
    id: `CN-FC-${4000 + i}`,
    ownerId: owner.id,
    name: `${owner.company} — ${pick(["Unit I", "Unit II", "Unit III", "Central Yard", "Riverside Block", "Highway Hub"])}`,
    city: owner.city,
    state: owner.state,
    type: FACILITY_TYPES[i % FACILITY_TYPES.length],
    totalMt,
    occupiedMt: Math.round(totalMt * ratio),
    tempMonitoring: i % 23 === 0 ? "Alert" : i % 17 === 0 ? "Offline" : "Online",
    verification:
      verifyRoll === 0
        ? "In Review"
        : verifyRoll === 1
          ? "Pending"
          : verifyRoll === 2
            ? "Rejected"
            : "Verified",
    maintenance: i % 9 === 0 ? "Under Maintenance" : "Operational",
    chamberCount: int(4, 10),
    established: int(2004, 2024),
  };
});

export const chambers: Chamber[] = facilities.flatMap((f, fi) =>
  Array.from({ length: f.chamberCount }, (_, ci) => {
    const capacityMt = Math.round(f.totalMt / f.chamberCount);
    const vacant = (fi + ci) % 5 === 0;
    const maintenance = (fi + ci) % 13 === 0;
    const occupiedMt = maintenance
      ? 0
      : vacant
        ? Math.round(capacityMt * 0.08)
        : Math.round(capacityMt * between(0.6, 0.98));
    const crop = CROPS[(fi * 3 + ci * 5) % CROPS.length].name;
    const targetC =
      f.type === "Cold Storage"
        ? pick([2, 4, 6])
        : f.type === "Controlled Atmosphere"
          ? pick([0, 1, 2])
          : f.type === "Ripening Chamber"
            ? 14
            : 24;
    return {
      id: `${f.id}-C${pad(ci + 1)}`,
      facilityId: f.id,
      name: `Chamber ${String.fromCharCode(65 + (ci % 6))}-${pad(ci + 1)}`,
      crop: maintenance ? "—" : crop,
      capacityMt,
      occupiedMt,
      temperatureC: maintenance ? targetC : Number((targetC + between(-0.8, 1.1)).toFixed(1)),
      targetC,
      status: maintenance ? "Maintenance" : vacant ? "Vacant" : "In Use",
    };
  }),
);

/* ------------------------------------------------------------------ */
/* Transporters, vehicles, drivers                                     */
/* ------------------------------------------------------------------ */

const TRANSPORTER_COUNT = 64;
export const transporters: Transporter[] = Array.from({ length: TRANSPORTER_COUNT }, (_, i) => {
  const loc = DISTRICT_VILLAGES[(i * 7 + 2) % DISTRICT_VILLAGES.length];
  const p = personName(1700 + i);
  const roll = i % 10;
  const verified: KycStatus =
    roll === 0 ? "In Review" : roll === 1 ? "Pending" : roll === 2 ? "Rejected" : "Verified";
  return {
    id: `CN-TR-${5000 + i}`,
    name: p.full,
    company: `${["Sai", "Shree", "Balaji", "Highway", "Rapid", "Kisan", "Sagar", "Metro", "Gati", "Veer"][i % 10]} ${
      [
        "Roadlines",
        "Transport Co.",
        "Logistics",
        "Carriers",
        "Freight Movers",
        "Cargo",
        "Roadways",
        "Express",
      ][(i + Math.floor(i / 10) * 3) % 8]
    }`,
    phone: phone(i + 1200),
    email: `transporter${i + 1}@${pick(["gmail.com", "outlook.com", "cropnest.in"])}`,
    city: loc.district,
    state: loc.state,
    registeredOn: dateAgo(int(20, 1100), int(0, 10)),
    verified,
    account:
      verified === "Rejected"
        ? "Suspended"
        : verified === "Pending"
          ? "Pending"
          : i % 27 === 0
            ? "Suspended"
            : "Active",
    operatingIn: [
      loc.state,
      ...(chance(0.6) ? [DISTRICT_VILLAGES[(i + 5) % DISTRICT_VILLAGES.length].state] : []),
    ],
  };
});

const VEHICLE_CATEGORIES = [
  "Reefer Truck",
  "32ft MXL",
  "14ft Truck",
  "Pickup",
  "Container",
] as const;
const VEHICLE_STATE_CODES = ["MH", "KA", "MP", "UP", "PB", "GJ", "AP", "TS", "RJ", "WB"];

export const drivers: Driver[] = transporters.flatMap((t, ti) =>
  Array.from({ length: int(1, 3) }, (_, di) => {
    const p = personName(2500 + ti * 3 + di);
    return {
      id: `CN-DR-${7000 + ti * 3 + di}`,
      transporterId: t.id,
      name: p.full,
      phone: phone(3000 + ti * 3 + di),
      licenseNo: `${VEHICLE_STATE_CODES[ti % 10]}-${pad(int(10, 49))}-${2016 + ((ti + di) % 8)}-${pad(int(100000, 999999), 6)}`,
      experienceYears: int(3, 19),
      rating: Number(between(3.9, 4.9).toFixed(1)),
      status: pick(["On Duty", "Available", "Off Duty"] as const),
    };
  }),
);

export const vehicles: Vehicle[] = transporters.flatMap((t, ti) => {
  const ownDrivers = drivers.filter((d) => d.transporterId === t.id);
  return Array.from({ length: int(1, 4) }, (_, vi) => {
    const statusRoll = (ti * 3 + vi) % 7;
    const code = VEHICLE_STATE_CODES[ti % 10];
    return {
      id: `CN-VH-${6000 + ti * 4 + vi}`,
      transporterId: t.id,
      regNo: `${code}-${pad(int(10, 49))} ${String.fromCharCode(65 + ((ti + vi) % 26))}${String.fromCharCode(65 + ((ti * 2 + vi + 3) % 26))} ${1000 + ((ti * 37 + vi * 941) % 8999)}`,
      category: VEHICLE_CATEGORIES[(ti + vi) % VEHICLE_CATEGORIES.length],
      capacityMt: Number(between(1.2, 22).toFixed(1)),
      status: statusRoll === 0 ? "Maintenance" : statusRoll <= 3 ? "On Trip" : "Available",
      driverId: ownDrivers[vi % ownDrivers.length].id,
      maintenance: (ti + vi) % 6 === 0 ? "Service due" : "Up to date",
      lastService: dateAgo(int(5, 120)),
    } satisfies Vehicle;
  });
});

/* ------------------------------------------------------------------ */
/* Produce lots                                                        */
/* ------------------------------------------------------------------ */

const LOT_COUNT = 320;
const LOT_STATUS: LotStatus[] = [
  "Available",
  "Available",
  "Available",
  "Available",
  "Available",
  "Stored",
  "Stored",
  "Stored",
  "Stored",
  "Reserved",
  "Reserved",
  "Sold",
  "Sold",
  "Sold",
  "Verified",
  "Verified",
  "Created",
  "Completed",
  "Completed",
];

const verifiedFacilities = facilities.filter(
  (f) => f.verification === "Verified" && f.maintenance === "Operational",
);

export const lots: ProduceLot[] = Array.from({ length: LOT_COUNT }, (_, i) => {
  const farmer = farmers[(i * 37 + 5) % FARMER_COUNT];
  const crop = CROPS[(i * 5 + 2) % CROPS.length];
  const status = LOT_STATUS[i % LOT_STATUS.length];
  const verification: ProduceLot["verification"] =
    status === "Created"
      ? "Pending"
      : i % 29 === 0
        ? "Pending"
        : i % 41 === 0
          ? "Rejected"
          : "Verified";
  return {
    id: `CN-LOT-${90000 + i}`,
    farmerId: farmer.id,
    crop: crop.name,
    category: crop.category,
    qty: Number(between(12, 480).toFixed(0)),
    grade: (i % 5 === 0 ? "B" : i % 11 === 0 ? "C" : "A") as ProduceLot["grade"],
    moisture: Number(between(8.5, 15.8).toFixed(1)),
    harvestDate: dateAgo(int(0, 42)),
    expectedPrice: Math.round(crop.base * between(0.9, 1.18)),
    status,
    verification,
    createdAt: dateAgo(int(0, 48), int(0, 20)),
    facilityId:
      status === "Stored" ? verifiedFacilities[i % verifiedFacilities.length].id : undefined,
  };
});

/* ------------------------------------------------------------------ */
/* Storage bookings                                                    */
/* ------------------------------------------------------------------ */

const BOOKING_COUNT = 180;
const BOOKING_STATUS: BookingStatus[] = [
  "Active",
  "Active",
  "Active",
  "Active",
  "Active",
  "Active",
  "Pending",
  "Pending",
  "Confirmed",
  "Confirmed",
  "Completed",
  "Completed",
  "Completed",
  "Completed",
  "Cancelled",
];

export const bookings: Booking[] = Array.from({ length: BOOKING_COUNT }, (_, i) => {
  const lot = lots[(i * 3 + 7) % LOT_COUNT];
  const facility = verifiedFacilities[(i * 5) % verifiedFacilities.length];
  const facilityChambers = chambers.filter((c) => c.facilityId === facility.id);
  const chamber = facilityChambers[i % facilityChambers.length];
  const status = BOOKING_STATUS[i % BOOKING_STATUS.length];
  const duration = int(21, 92);
  const startOffset =
    status === "Completed"
      ? int(40, 140)
      : status === "Active"
        ? int(3, 34)
        : status === "Cancelled"
          ? int(6, 70)
          : -int(1, 6);
  const endOffset = status === "Completed" ? int(1, 30) : startOffset - duration;
  const qty = Math.max(10, Math.min(lot.qty, Math.round(between(15, 160))));
  const amount = Math.round(qty * 185 * between(0.8, 3));
  return {
    id: `CN-BK-${50000 + i}`,
    farmerId: lot.farmerId,
    lotId: lot.id,
    facilityId: facility.id,
    chamber: chamber.name,
    crop: lot.crop,
    qty,
    startDate: dateAgo(startOffset),
    endDate: dateAgo(endOffset),
    amount,
    status,
    createdAt: dateAgo(startOffset + int(0, 4), int(0, 18)),
  };
});

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

const ORDER_COUNT = 210;
const ORDER_STATUS: { payment: Order["payment"]; fulfilment: Order["fulfilment"] }[] = [
  { payment: "Paid", fulfilment: "Delivered" },
  { payment: "Paid", fulfilment: "Delivered" },
  { payment: "Paid", fulfilment: "Delivered" },
  { payment: "Paid", fulfilment: "In Transit" },
  { payment: "Paid", fulfilment: "In Transit" },
  { payment: "Paid", fulfilment: "Dispatched" },
  { payment: "Paid", fulfilment: "Processing" },
  { payment: "Pending", fulfilment: "Processing" },
  { payment: "Pending", fulfilment: "Dispatched" },
  { payment: "Pending", fulfilment: "In Transit" },
  { payment: "Failed", fulfilment: "Processing" },
  { payment: "Refunded", fulfilment: "Cancelled" },
  { payment: "Paid", fulfilment: "Cancelled" },
  { payment: "Paid", fulfilment: "Delivered" },
  { payment: "Paid", fulfilment: "Delivered" },
];

export const orders: Order[] = Array.from({ length: ORDER_COUNT }, (_, i) => {
  const buyer = buyers[(i * 5 + 3) % BUYER_COUNT];
  const crop = CROPS[(i * 3 + 1) % CROPS.length];
  const sellerType: Order["sellerType"] = i % 4 === 0 ? "FPO" : "Farmer";
  const sellerId =
    sellerType === "FPO" ? fpos[i % FPO_COUNT].id : farmers[(i * 13 + 5) % FARMER_COUNT].id;
  const qty = Number(between(8, 220).toFixed(0));
  const rate = Math.round(crop.base * between(0.92, 1.16));
  const flow = ORDER_STATUS[i % ORDER_STATUS.length];
  return {
    id: `CN-ORD-${70000 + i}`,
    buyerId: buyer.id,
    sellerType,
    sellerId,
    crop: crop.name,
    qty,
    rate,
    value: qty * rate,
    date: dateAgo(int(0, 64), int(0, 22)),
    payment: flow.payment,
    fulfilment: flow.fulfilment,
    destination: `${buyer.city}, ${buyer.state}`,
  };
});

/* ------------------------------------------------------------------ */
/* Transport                                                           */
/* ------------------------------------------------------------------ */

const TRANSPORT_STATUS: TransportStatus[] = [
  "Delivered",
  "Delivered",
  "Delivered",
  "Delivered",
  "Delivered",
  "In Transit",
  "In Transit",
  "In Transit",
  "Picked Up",
  "Picked Up",
  "Assigned",
  "Assigned",
  "Delayed",
];

const CHECKPOINTS = [
  "Departed pickup mandi yard",
  "Crossed district toll plaza",
  "Highway dhaba halt — 20 min",
  "Cold-chain temperature logged 4.1°C",
  "Entered destination district",
  "Arrived at buyer warehouse gate",
];

export const transports: Transport[] = orders.slice(0, 150).map((order, i) => {
  const transporter = transporters[(i * 7) % TRANSPORTER_COUNT];
  const ownVehicles = vehicles.filter((v) => v.transporterId === transporter.id);
  const vehicle = ownVehicles[i % ownVehicles.length];
  const ownDrivers = drivers.filter((d) => d.transporterId === transporter.id);
  const driver = ownDrivers[i % ownDrivers.length];
  const farmer =
    order.sellerType === "Farmer" ? farmers.find((f) => f.id === order.sellerId) : undefined;
  const status = TRANSPORT_STATUS[i % TRANSPORT_STATUS.length];
  const progress =
    status === "Delivered"
      ? 100
      : status === "Assigned"
        ? 0
        : status === "Picked Up"
          ? int(8, 22)
          : status === "Delayed"
            ? int(35, 72)
            : int(38, 88);
  return {
    id: `CN-TPT-${30000 + i}`,
    orderId: order.id,
    transporterId: transporter.id,
    vehicleId: vehicle.id,
    driverId: driver.id,
    pickup: farmer
      ? `${farmer.village}, ${farmer.district}`
      : `${fpos[i % FPO_COUNT].district}, ${fpos[i % FPO_COUNT].state}`,
    delivery: order.destination,
    pickupDate: dateAgo(int(0, 12), int(0, 20)),
    eta: dateAgo(-int(0, 2), int(0, 12)),
    status,
    progress,
    distanceKm: int(140, 1480),
    lastCheckpoint:
      status === "Delivered"
        ? CHECKPOINTS[5]
        : status === "Assigned"
          ? "Awaiting driver acceptance"
          : CHECKPOINTS[i % 5],
  };
});

/* ------------------------------------------------------------------ */
/* Transactions                                                        */
/* ------------------------------------------------------------------ */

const TXN_TYPES: Transaction["type"][] = [
  "Order Settlement",
  "Storage Fee",
  "Transport Fee",
  "Platform Commission",
  "Payout",
  "Refund",
];
const TXN_COUNT = 330;

export const transactions: Transaction[] = Array.from({ length: TXN_COUNT }, (_, i) => {
  const type = TXN_TYPES[i % TXN_TYPES.length];
  const statusRoll = i % 19;
  const status: Transaction["status"] =
    statusRoll === 0 || statusRoll === 7
      ? "Failed"
      : statusRoll === 3 || statusRoll === 11
        ? "Pending"
        : "Success";
  const base =
    type === "Platform Commission"
      ? between(900, 9200)
      : type === "Storage Fee"
        ? between(12000, 148000)
        : type === "Transport Fee"
          ? between(9000, 64000)
          : between(28000, 920000);
  let userId = "";
  let userName = "";
  let role: Transaction["role"] = "Farmer";
  let refId = "";
  if (type === "Order Settlement" || type === "Refund" || type === "Platform Commission") {
    const order = orders[(i * 7) % ORDER_COUNT];
    const buyer = buyers.find((b) => b.id === order.buyerId)!;
    userId = buyer.id;
    userName = buyer.company;
    role = "Buyer";
    refId = order.id;
  } else if (type === "Storage Fee") {
    const booking = bookings[(i * 11) % BOOKING_COUNT];
    const owner = storageOwners[i % STORAGE_COUNT];
    userId = owner.id;
    userName = owner.company;
    role = "Storage Owner";
    refId = booking.id;
  } else if (type === "Transport Fee") {
    const t = transporters[i % TRANSPORTER_COUNT];
    userId = t.id;
    userName = t.company;
    role = "Transporter";
    refId = transports[i % transports.length].id;
  } else {
    const f = i % 3 === 0 ? undefined : farmers[(i * 17) % FARMER_COUNT];
    if (f) {
      userId = f.id;
      userName = f.name;
      role = "Farmer";
    } else {
      const fpo = fpos[i % FPO_COUNT];
      userId = fpo.id;
      userName = fpo.name;
      role = "FPO";
    }
    refId = `CN-PAY-${40000 + i}`;
  }
  return {
    id: `CN-TXN-${80000 + i}`,
    userId,
    userName,
    role,
    type,
    amount: Math.round(base),
    method: pick(["UPI", "NEFT", "Wallet", "Card"] as const),
    date: timeAgo(int(0, 44), int(0, 21)),
    status,
    refId,
  };
});

/* ------------------------------------------------------------------ */
/* Disputes                                                            */
/* ------------------------------------------------------------------ */

const DISPUTE_CATEGORIES = [
  "Quality mismatch",
  "Quantity shortfall",
  "Payment delay",
  "Storage damage",
  "Late delivery",
  "Cancelled order",
];
const DISPUTE_DESC: Record<string, string> = {
  "Quality mismatch":
    "Buyer reports that the delivered lot grade does not match the verified A-grade quality certificate issued at booking time.",
  "Quantity shortfall":
    "Buyer claims the weighed quantity at delivery was lower than the invoiced quantity by more than the allowed 1.5% transit loss.",
  "Payment delay":
    "Seller reports that the settlement has not been credited 11 days after delivery confirmation on the platform.",
  "Storage damage":
    "Farmer reports moisture ingress in the stored stock and requests a joint inspection of the chamber log.",
  "Late delivery":
    "Buyer reports the consignment arrived 26 hours past the committed delivery window, missing the mandi morning slot.",
  "Cancelled order":
    "Buyer cancelled the order after dispatch and has requested a full refund including transport charges.",
};

export const disputes: Dispute[] = Array.from({ length: 26 }, (_, i) => {
  const order = orders[(i * 9 + 4) % ORDER_COUNT];
  const buyer = buyers.find((b) => b.id === order.buyerId)!;
  const farmer = farmers.find((f) => f.id === order.sellerId) ?? farmers[(i * 7) % FARMER_COUNT];
  const category = DISPUTE_CATEGORIES[i % DISPUTE_CATEGORIES.length];
  const byFarmer = i % 2 === 1;
  const statusRoll = i % 9;
  const status: DisputeStatus =
    statusRoll === 0
      ? "Escalated"
      : statusRoll <= 3
        ? "Under Review"
        : statusRoll <= 6
          ? "Open"
          : "Resolved";
  const submittedDays = int(1, 18);
  return {
    id: `CN-DSP-${2000 + i}`,
    raisedBy: byFarmer ? farmer.name : buyer.company,
    raisedByRole: byFarmer ? "Farmer" : "Buyer",
    against: byFarmer ? buyer.company : farmer.name,
    againstRole: byFarmer ? "Buyer" : "Farmer",
    refType: i % 4 === 3 ? "Booking" : "Order",
    refId: i % 4 === 3 ? bookings[(i * 5) % BOOKING_COUNT].id : order.id,
    category,
    description: DISPUTE_DESC[category],
    submitted: dateAgo(submittedDays, int(0, 14)),
    priority: (status === "Escalated"
      ? "High"
      : i % 3 === 0
        ? "High"
        : i % 3 === 1
          ? "Medium"
          : "Low") as Dispute["priority"],
    status,
    evidence:
      i % 4 === 0
        ? [
            { name: "delivery_photo_01.jpg", size: "2.4 MB" },
            { name: "weighbridge_slip.pdf", size: "486 KB" },
          ]
        : i % 4 === 1
          ? [
              { name: "chamber_log_export.csv", size: "118 KB" },
              { name: "stock_photo_02.jpg", size: "1.9 MB" },
            ]
          : [{ name: "invoice_copy.pdf", size: "322 KB" }],
    messages: [
      {
        author: byFarmer ? farmer.name : buyer.company,
        role: "Complainant",
        at: timeAgo(submittedDays, 6),
        text: `Raised a ${category.toLowerCase()} dispute for ${i % 4 === 3 ? "booking" : "order"} ${i % 4 === 3 ? bookings[(i * 5) % BOOKING_COUNT].id : order.id}. Requesting review of the attached records.`,
      },
      ...(status !== "Open"
        ? [
            {
              author: byFarmer ? buyer.company : farmer.name,
              role: "Respondent" as const,
              at: timeAgo(Math.max(0, submittedDays - 1), 4),
              text: "Records shared with the platform team. The consignment was handled as per the agreed specification at pickup.",
            },
          ]
        : []),
      ...(status === "Under Review" || status === "Resolved" || status === "Escalated"
        ? [
            {
              author: "Aarav Mehta",
              role: "Admin" as const,
              at: timeAgo(Math.max(0, submittedDays - 2), 2),
              text:
                status === "Resolved"
                  ? "Verified the weighbridge and cold-chain logs. Partial credit issued and both parties notified."
                  : "Assigned to the trust & safety desk. Joint inspection scheduled with the facility owner.",
            },
          ]
        : []),
    ],
    remarks: status === "Resolved" ? "Resolved with partial refund of transport charges." : "",
  };
});

/* ------------------------------------------------------------------ */
/* Verification queue                                                  */
/* ------------------------------------------------------------------ */

function docsFor(type: VerificationType, seed: number): VerificationRequest["docs"] {
  const base: Record<VerificationType, string[]> = {
    "Farmer KYC": [
      "Aadhaar Card",
      "PAN Card (optional)",
      "Land Record 7/12 Extract",
      "Bank Passbook",
    ],
    "Buyer KYC": ["GST Certificate", "PAN Card", "Trade Licence", "Cancelled Cheque"],
    "Storage Owner": [
      "GST Certificate",
      "Warehouse Licence",
      "Property Documents",
      "Insurance Policy",
    ],
    Transporter: ["Vehicle RC", "Driving Licence", "Insurance Certificate", "Fleet Permit"],
    FPO: ["FPO Registration Certificate", "Board Resolution", "PAN Card", "Bank Statement"],
    "Storage Facility": [
      "Facility Licence",
      "Fire Safety NOC",
      "Cold-chain Audit Report",
      "Site Photographs",
    ],
  };
  return base[type].map((name, idx) => ({
    name,
    status:
      idx === 0
        ? "Verified"
        : (seed + idx) % 7 === 0
          ? "Tampered"
          : (seed + idx) % 3 === 0
            ? "Pending"
            : "Verified",
  }));
}

const verificationRequests: VerificationRequest[] = [];
let vrCounter = 0;
function pushVerification(
  type: VerificationType,
  entityId: string,
  applicant: string,
  meta: string,
  submittedAt: string,
) {
  const id = `CN-VR-${6000 + vrCounter}`;
  verificationRequests.push({
    id,
    type,
    entityId,
    applicant,
    meta,
    submittedAt,
    status: "Pending",
    docs: docsFor(type, vrCounter),
  });
  vrCounter += 1;
}

farmers
  .filter((f) => f.kyc === "Pending" || f.kyc === "In Review")
  .slice(0, 9)
  .forEach((f) =>
    pushVerification(
      "Farmer KYC",
      f.id,
      f.name,
      `${f.village}, ${f.district} · ${f.state}`,
      timeAgo(int(0, 6), int(1, 20)),
    ),
  );
buyers
  .filter((b) => b.kyc === "Pending" || b.kyc === "In Review")
  .slice(0, 6)
  .forEach((b) =>
    pushVerification(
      "Buyer KYC",
      b.id,
      b.company,
      `${b.businessType} · ${b.city}, ${b.state}`,
      timeAgo(int(0, 8), int(1, 18)),
    ),
  );
storageOwners
  .filter((s) => s.verified === "Pending" || s.verified === "In Review")
  .slice(0, 4)
  .forEach((s) =>
    pushVerification(
      "Storage Owner",
      s.id,
      s.company,
      `${s.city}, ${s.state}`,
      timeAgo(int(0, 9), int(1, 12)),
    ),
  );
transporters
  .filter((t) => t.verified === "Pending" || t.verified === "In Review")
  .slice(0, 5)
  .forEach((t) =>
    pushVerification(
      "Transporter",
      t.id,
      t.company,
      `${t.city}, ${t.state}`,
      timeAgo(int(0, 7), int(1, 16)),
    ),
  );
fpos
  .filter((f) => f.verified === "Pending" || f.verified === "In Review")
  .forEach((f) =>
    pushVerification(
      "FPO",
      f.id,
      f.name,
      `${f.district}, ${f.state}`,
      timeAgo(int(0, 10), int(1, 10)),
    ),
  );
facilities
  .filter((f) => f.verification === "Pending" || f.verification === "In Review")
  .slice(0, 8)
  .forEach((f) =>
    pushVerification(
      "Storage Facility",
      f.id,
      f.name,
      `${f.city}, ${f.state} · ${f.type}`,
      timeAgo(int(0, 11), int(1, 9)),
    ),
  );
verificationRequests.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

const notifSeed: Array<Pick<AppNotification, "type" | "title" | "body" | "href">> = [
  {
    type: "Registration",
    title: "New farmer registered",
    body: "Sunita Patil from Sinnar, Nashik joined and submitted KYC documents.",
    href: "/farmers",
  },
  {
    type: "Verification",
    title: "Storage facility awaiting audit",
    body: "Gokul Cold Storage — Unit II has been pending verification for 4 days.",
    href: "/verification",
  },
  {
    type: "Booking",
    title: "New storage booking request",
    body: "120 qtl of Hybrid Potato requested at Sahyadri Cold Storage for 60 days.",
    href: "/bookings",
  },
  {
    type: "Order",
    title: "Order dispatched",
    body: "CN-ORD-70012 (Tomato, 84 qtl) has left the pickup yard toward Mumbai.",
    href: "/orders",
  },
  {
    type: "Dispute",
    title: "Dispute escalated to priority review",
    body: "CN-DSP-2009 — Quantity shortfall on a tomato consignment requires a decision.",
    href: "/disputes",
  },
  {
    type: "Payment",
    title: "Payout failed",
    body: "NEFT payout of ₹1,42,600 to Balaji Agro Foods was returned by the bank.",
    href: "/payments",
  },
  {
    type: "System",
    title: "Scheduled maintenance complete",
    body: "Market price feed synced from 42 mandis with no data loss.",
    href: "/market-intelligence",
  },
  {
    type: "Order",
    title: "Bulk enquiry received",
    body: "Ratnagiri Exports enquired for 400 qtl of Alphonso Mango over the next 3 weeks.",
    href: "/orders",
  },
  {
    type: "Verification",
    title: "FPO verification submitted",
    body: "Nashik Kisan Producer Company uploaded its board resolution and registration certificate.",
    href: "/verification",
  },
  {
    type: "Booking",
    title: "Booking expiring in 3 days",
    body: "CN-BK-50021 for Onion at 9°C chamber expires on 31 Dec 2026.",
    href: "/bookings",
  },
];

export const notifications: AppNotification[] = Array.from({ length: 26 }, (_, i) => {
  const seed = notifSeed[i % notifSeed.length];
  return {
    id: `CN-NT-${1000 + i}`,
    ...seed,
    at: timeAgo(Math.floor(i / 2), int(0, 22)),
    read: i > 8,
  };
});

/* ------------------------------------------------------------------ */
/* Audit log                                                           */
/* ------------------------------------------------------------------ */

const ADMINS = ["Aarav Mehta", "Priya Nair", "Rohan Deshpande", "Zoya Khan"];
const AUDIT_SEED: Array<Pick<AuditLog, "action" | "module" | "description">> = [
  {
    action: "Approved verification",
    module: "Verification Center",
    description: "Farmer KYC approved after land record cross-check with state registry.",
  },
  {
    action: "Suspended account",
    module: "Farmers",
    description: "Account suspended pending re-submission of bank details.",
  },
  {
    action: "Updated booking",
    module: "Storage Bookings",
    description: "Booking moved from Pending to Confirmed after capacity check.",
  },
  {
    action: "Refund issued",
    module: "Payments",
    description: "Refund of transport charges processed to buyer wallet.",
  },
  {
    action: "Resolved dispute",
    module: "Disputes",
    description: "Dispute closed with partial credit to buyer; seller notified.",
  },
  {
    action: "Exported report",
    module: "Analytics & Reports",
    description: "Monthly order analytics exported as CSV.",
  },
  {
    action: "Changed platform fee",
    module: "Settings",
    description: "Platform commission updated for order settlements.",
  },
  {
    action: "Verified facility",
    module: "Storage Owners",
    description: "Cold storage audit report approved and monitoring enabled.",
  },
  {
    action: "Added FPO member",
    module: "FPO Management",
    description: "Farmer mapped to FPO after consent confirmation.",
  },
  {
    action: "Cancelled order",
    module: "Orders",
    description: "Order cancelled on buyer request before dispatch.",
  },
  {
    action: "Approved payout",
    module: "Payments",
    description: "Weekly farmer payout batch approved for settlement.",
  },
  {
    action: "Flagged document",
    module: "Verification Center",
    description: "Uploaded licence flagged as tampered during manual review.",
  },
];

export const auditLogs: AuditLog[] = Array.from({ length: 64 }, (_, i) => {
  const seed = AUDIT_SEED[i % AUDIT_SEED.length];
  return {
    id: `CN-AUD-${5000 + i}`,
    admin: ADMINS[i % ADMINS.length],
    ...seed,
    at: timeAgo(Math.floor(i / 4), int(0, 22)),
    ip: `10.${int(10, 60)}.${int(1, 220)}.${int(2, 250)}`,
  };
});

/* ------------------------------------------------------------------ */
/* Market intelligence (demonstration data)                            */
/* ------------------------------------------------------------------ */

const MANDIS = [
  { mandi: "Lasalgaon APMC", state: "Maharashtra" },
  { mandi: "Pimpalgaon APMC", state: "Maharashtra" },
  { mandi: "Yeshwanthpur APMC", state: "Karnataka" },
  { mandi: "Indore Choithram", state: "Madhya Pradesh" },
  { mandi: "Azadpur Mandi", state: "Delhi NCR" },
  { mandi: "Rajkot APMC", state: "Gujarat" },
  { mandi: "Warangal APMC", state: "Telangana" },
  { mandi: "Kurnool Market Yard", state: "Andhra Pradesh" },
];

export const market: MarketPrice[] = CROPS.flatMap((crop, ci) =>
  Array.from({ length: 3 }, (_, mi) => {
    const mandi = MANDIS[(ci * 2 + mi * 3) % MANDIS.length];
    const modal = Math.round(crop.base * between(0.86, 1.24));
    return {
      id: `CN-MK-${1000 + ci * 10 + mi}`,
      crop: crop.name,
      category: crop.category,
      mandi: mandi.mandi,
      state: mandi.state,
      minPrice: Math.round(modal * 0.9),
      modalPrice: modal,
      maxPrice: Math.round(modal * 1.12),
      changePct: Number(between(-6.5, 8.5).toFixed(1)),
      arrivals: Number(between(120, 2400).toFixed(0)),
    };
  }),
);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const priceTrends: Record<string, { month: string; price: number }[]> = Object.fromEntries(
  CROPS.map((crop, ci) => {
    const r = makeRng(7000 + ci * 31);
    return [
      crop.name,
      MONTHS.map((month, mi) => {
        const seasonal = 1 + 0.14 * Math.sin(((mi + ci) / 12) * Math.PI * 2);
        return { month, price: Math.round(crop.base * seasonal * (0.94 + r() * 0.16)) };
      }),
    ];
  }),
);

/* ------------------------------------------------------------------ */
/* Chart series (deterministic demonstration data)                     */
/* ------------------------------------------------------------------ */

export const growthSeries: Record<
  "7d" | "30d" | "12m",
  { label: string; registrations: number; activity: number }[]
> = {
  "7d": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => ({
    label,
    registrations: [18, 24, 21, 31, 27, 38, 33][i],
    activity: [212, 268, 241, 318, 297, 356, 329][i],
  })),
  "30d": ["01", "04", "07", "10", "13", "16", "19", "22", "25", "28"].map((label, i) => ({
    label: `${label} Dec`,
    registrations: [22, 27, 25, 34, 31, 42, 38, 46, 41, 49][i],
    activity: [240, 276, 262, 318, 331, 372, 358, 402, 391, 428][i],
  })),
  "12m": MONTHS.map((label, i) => ({
    label,
    registrations: [48, 56, 61, 58, 74, 82, 79, 96, 104, 118, 127, 142][i],
    activity: [420, 468, 512, 494, 588, 642, 618, 712, 764, 828, 886, 952][i],
  })),
};

export const revenueSeries: Record<
  "daily" | "weekly" | "monthly" | "yearly",
  { label: string; value: number }[]
> = {
  daily: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => ({
    label,
    value: [86400, 112300, 97300, 148600, 132900, 164200, 121400][i],
  })),
  weekly: ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9", "W10"].map((label, i) => ({
    label,
    value: [612000, 684000, 729000, 803000, 768000, 892000, 946000, 1012000, 978000, 1084000][i],
  })),
  monthly: MONTHS.map((label, i) => ({
    label,
    value: [
      2180000, 2440000, 2620000, 2510000, 2890000, 3140000, 3380000, 3220000, 3690000, 3980000,
      4210000, 4460000,
    ][i],
  })),
  yearly: ["2021", "2022", "2023", "2024", "2025", "2026"].map((label, i) => ({
    label,
    value: [9800000, 14200000, 19800000, 27600000, 34100000, 41200000][i],
  })),
};

export const ROLE_COLORS = {
  Farmers: "var(--chart-1)",
  Buyers: "var(--chart-2)",
  "Storage Owners": "var(--chart-3)",
  Transporters: "var(--chart-4)",
  FPOs: "var(--chart-5)",
};

/* ------------------------------------------------------------------ */
/* Seed factory                                                        */
/* ------------------------------------------------------------------ */

export const defaultSettings: Settings = {
  profile: {
    name: "Aarav Mehta",
    email: "aarav@cropnest.in",
    phone: "+91 98200 41152",
    role: "Super Admin",
    timezone: "Asia/Kolkata (GMT +05:30)",
  },
  platform: {
    name: "CropNest",
    supportEmail: "support@cropnest.in",
    commissionPct: 2.5,
    gstin: "27AABCC1234D1Z5",
    autoApproveLots: false,
    maintenanceMode: false,
  },
  notifications: {
    kyc: true,
    bookings: true,
    orders: true,
    disputes: true,
    payments: false,
    digest: true,
  },
  security: { twoFactor: true, sessionMinutes: 30, ipAllowlist: false },
  permissions: [
    { role: "Super Admin", approveKyc: true, payouts: true, disputes: true, exports: true },
    { role: "Operations Admin", approveKyc: true, payouts: false, disputes: true, exports: true },
    { role: "Finance Admin", approveKyc: false, payouts: true, disputes: false, exports: true },
    { role: "Support Admin", approveKyc: false, payouts: false, disputes: true, exports: false },
  ],
};

export function createSeed(): AdminData {
  return JSON.parse(
    JSON.stringify({
      farmers,
      buyers,
      storageOwners,
      facilities,
      chambers,
      transporters,
      vehicles,
      drivers,
      fpos,
      lots,
      bookings,
      orders,
      transports,
      transactions,
      disputes,
      verifications: verificationRequests,
      notifications,
      auditLogs,
      market,
      settings: defaultSettings,
    }),
  ) as AdminData;
}

export const ADMIN_USER = {
  name: "Aarav Mehta",
  role: "Super Admin",
  email: "aarav@cropnest.in",
};
