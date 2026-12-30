import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as mock from "../data/mock";
import * as seeds from "../data/mockModules";
import { shortDate } from "../lib/format";
import type {
  Account,
  Aggregation,
  AppNotification,
  Bid,
  BidStatus,
  Booking,
  BookingStatus,
  BuyerOrgProfile,
  ConsolidatedLot,
  CropKey,
  CropRecord,
  Driver,
  Farm,
  FpoProfile,
  Grade,
  HarvestRecord,
  InventoryItem,
  Invoice,
  LotStatus,
  MaintenanceTask,
  Member,
  MoistureRecord,
  Order,
  Payment,
  ProduceLot,
  QualityCheck,
  QualityReport,
  Requirement,
  RoleKey,
  RoleProfile,
  SensorReading,
  StorageFacility,
  Supplier,
  Transaction,
  TransportDocument,
  TransportLoad,
  TransportOffer,
  TransportRequest,
  UserSettings,
  Vehicle,
  WarehouseSlot,
} from "../types";

const STORAGE_KEY = "cropnest-mobile-v2";

export interface Toast {
  id: number;
  message: string;
  tone: "success" | "info" | "warning" | "danger";
}

interface Collections {
  farms: Farm[];
  cropRecords: CropRecord[];
  harvestRecords: HarvestRecord[];
  qualityReports: QualityReport[];
  moistureRecords: MoistureRecord[];
  buyerOrgs: BuyerOrgProfile[];
  requirements: Requirement[];
  suppliers: Supplier[];
  drivers: Driver[];
  transportRequests: TransportRequest[];
  transportOffers: TransportOffer[];
  warehouseSlots: WarehouseSlot[];
  inventory: InventoryItem[];
  sensorReadings: SensorReading[];
  maintenanceTasks: MaintenanceTask[];
  payments: Payment[];
  transactions: Transaction[];
  invoices: Invoice[];
  aggregations: Aggregation[];
  qualityChecks: QualityCheck[];
  facilities: StorageFacility[];
  documents: TransportDocument[];
}

export type CollectionKey = keyof Collections;
export type CollectionItem<K extends CollectionKey> = Collections[K][number];
type LegacyCollectionKey =
  "lots" | "bookings" | "bids" | "orders" | "loads" | "members" | "fpoLots";

const moduleSeeds: Collections = {
  farms: seeds.initialFarms,
  cropRecords: seeds.initialCropRecords,
  harvestRecords: seeds.initialHarvestRecords,
  qualityReports: seeds.initialQualityReports,
  moistureRecords: seeds.initialMoistureRecords,
  buyerOrgs: seeds.initialBuyerOrgs,
  requirements: seeds.initialRequirements,
  suppliers: seeds.initialSuppliers,
  drivers: seeds.initialDrivers,
  transportRequests: seeds.initialTransportRequests,
  transportOffers: seeds.initialTransportOffers,
  warehouseSlots: seeds.initialWarehouseSlots,
  inventory: seeds.initialInventory,
  sensorReadings: seeds.initialSensorReadings,
  maintenanceTasks: seeds.initialMaintenanceTasks,
  payments: seeds.initialPayments,
  transactions: seeds.initialTransactions,
  invoices: seeds.initialInvoices,
  aggregations: seeds.initialAggregations,
  qualityChecks: seeds.initialQualityChecks,
  facilities: mock.facilities,
  documents: seeds.initialTransportDocuments,
};

interface AppState extends Collections {
  role: RoleKey | null;
  rememberSession: boolean;
  theme: "light" | "dark";
  lots: ProduceLot[];
  bookings: Booking[];
  bids: Bid[];
  orders: Order[];
  loads: TransportLoad[];
  vehicles: Vehicle[];
  members: Member[];
  fpoLots: ConsolidatedLot[];
  notifications: AppNotification[];
  savedLotIds: string[];
  compareLotIds: string[];
  fpoProfile: FpoProfile;
  settings: UserSettings;
  accounts: Account[];
  sessionId: string | null;
  verificationCode: string | null;
  pendingReset: { email: string; code: string } | null;
}

const defaultTheme = (): "light" | "dark" => {
  if (typeof window === "undefined") return "light";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const initialState: AppState = {
  role: null,
  rememberSession: true,
  theme: "light",
  lots: mock.initialLots,
  bookings: mock.initialBookings,
  bids: mock.initialBids,
  orders: mock.initialOrders,
  loads: mock.initialLoads,
  vehicles: mock.initialVehicles,
  members: mock.initialMembers,
  fpoLots: mock.initialConsolidatedLots,
  notifications: mock.initialNotifications,
  savedLotIds: ["LOT-1036", "LOT-1039"],
  compareLotIds: [],
  ...moduleSeeds,
  fpoProfile: seeds.initialFpoProfile,
  settings: seeds.initialSettings,
  accounts: seeds.initialAccounts,
  sessionId: null,
  verificationCode: null,
  pendingReset: null,
};

function isRoleKey(value: unknown): value is RoleKey {
  return (
    value === "farmer" ||
    value === "buyer" ||
    value === "transporter" ||
    value === "storage" ||
    value === "fpo"
  );
}

function isAccount(value: unknown): value is Account {
  if (!value || typeof value !== "object") return false;
  const account = value as Partial<Account>;
  return (
    typeof account.id === "string" &&
    typeof account.email === "string" &&
    typeof account.password === "string" &&
    isRoleKey(account.role)
  );
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

function loadState(): AppState {
  if (typeof window === "undefined") return { ...initialState, theme: defaultTheme() };
  try {
    if (import.meta.env.PROD) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { ...initialState, theme: defaultTheme() };
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...initialState, theme: defaultTheme() };
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const accounts = Array.isArray(parsed.accounts)
      ? parsed.accounts.filter(isAccount)
      : initialState.accounts;
    const rememberedAccount =
      typeof parsed.sessionId === "string"
        ? (accounts.find((account) => account.id === parsed.sessionId) ?? null)
        : null;
    const rememberSession = parsed.rememberSession !== false;
    const sessionId = rememberSession ? (rememberedAccount?.id ?? null) : null;
    const merged: AppState = {
      ...initialState,
      ...parsed,
      ...moduleSeeds,
      ...(parsed.farms ? { farms: parsed.farms } : {}),
      ...(parsed.cropRecords ? { cropRecords: parsed.cropRecords } : {}),
      ...(parsed.harvestRecords ? { harvestRecords: parsed.harvestRecords } : {}),
      ...(parsed.qualityReports ? { qualityReports: parsed.qualityReports } : {}),
      ...(parsed.moistureRecords ? { moistureRecords: parsed.moistureRecords } : {}),
      ...(parsed.buyerOrgs ? { buyerOrgs: parsed.buyerOrgs } : {}),
      ...(parsed.requirements ? { requirements: parsed.requirements } : {}),
      ...(parsed.suppliers ? { suppliers: parsed.suppliers } : {}),
      ...(parsed.drivers ? { drivers: parsed.drivers } : {}),
      ...(parsed.transportRequests ? { transportRequests: parsed.transportRequests } : {}),
      ...(parsed.transportOffers ? { transportOffers: parsed.transportOffers } : {}),
      ...(parsed.warehouseSlots ? { warehouseSlots: parsed.warehouseSlots } : {}),
      ...(parsed.inventory ? { inventory: parsed.inventory } : {}),
      ...(parsed.sensorReadings ? { sensorReadings: parsed.sensorReadings } : {}),
      ...(parsed.maintenanceTasks ? { maintenanceTasks: parsed.maintenanceTasks } : {}),
      ...(parsed.payments ? { payments: parsed.payments } : {}),
      ...(parsed.transactions ? { transactions: parsed.transactions } : {}),
      ...(parsed.invoices ? { invoices: parsed.invoices } : {}),
      ...(parsed.aggregations ? { aggregations: parsed.aggregations } : {}),
      ...(parsed.qualityChecks ? { qualityChecks: parsed.qualityChecks } : {}),
      ...(parsed.facilities ? { facilities: parsed.facilities } : {}),
      ...(parsed.documents ? { documents: parsed.documents } : {}),
      accounts,
      sessionId,
      role: sessionId && rememberedAccount ? rememberedAccount.role : null,
      rememberSession,
      theme: parsed.theme ?? defaultTheme(),
    };
    return merged;
  } catch {
    return { ...initialState, theme: defaultTheme() };
  }
}

function nextId(prefix: string, existing: string[]): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!existing.includes(candidate)) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-5)}`;
}

export interface NewLotInput {
  crop: CropKey;
  variety: string;
  qtyQuintal: number;
  grade: Grade;
  moisturePct: number;
  pricePerQuintal: number;
  village: string;
  harvestDate: string;
}

export interface NewBookingInput {
  facilityId: string;
  crop: CropKey;
  qtyQuintal: number;
  fromDate: string;
  toDate: string;
  lotId?: string;
}

export interface NewBidInput {
  lotId: string;
  qtyQuintal: number;
  pricePerQuintal: number;
  message: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: RoleKey;
  org: string;
  phone: string;
  place: string;
}

interface StoreValue extends AppState {
  profile: RoleProfile | null;
  sessionAccount: Account | null;
  roleNotifications: AppNotification[];
  unreadCount: number;
  toasts: Toast[];
  toast: (message: string, tone?: Toast["tone"]) => void;
  toggleTheme: () => void;
  resetDemo: () => void;
  create: <K extends CollectionKey>(key: K, item: CollectionItem<K>) => void;
  update: <K extends CollectionKey>(key: K, id: string, patch: Partial<CollectionItem<K>>) => void;
  remove: <K extends CollectionKey>(key: K, id: string) => void;
  patch: <K extends LegacyCollectionKey>(
    key: K,
    id: string,
    patch: Partial<AppState[K][number]>,
  ) => void;
  makeId: (prefix: string, existing: string[]) => string;
  updateSettings: (patch: Partial<UserSettings>) => void;
  updateFpoProfile: (patch: Partial<FpoProfile>) => void;
  updateAccount: (patch: Partial<Account>) => void;
  login: (
    identifier: string,
    password: string,
    rememberSession: boolean,
  ) => { ok: boolean; error?: string; account?: Account };
  register: (input: RegisterInput) => { ok: boolean; error?: string; account?: Account };
  verifyEmail: (code: string) => boolean;
  resendVerification: () => void;
  requestPasswordReset: (email: string) => { ok: boolean; error?: string; code?: string };
  resetPassword: (email: string, code: string, password: string) => { ok: boolean; error?: string };
  completeOnboarding: (patch: { name: string; org: string; place: string; phone: string }) => void;
  logout: () => void;
  addLot: (input: NewLotInput) => ProduceLot;
  setLotStatus: (id: string, status: LotStatus) => void;
  acceptReceivedBid: (id: string) => void;
  bookStorage: (input: NewBookingInput) => Booking | undefined;
  setBookingStatus: (id: string, status: BookingStatus) => void;
  placeBid: (input: NewBidInput) => void;
  addBid: (bid: Bid) => void;
  updateBid: (id: string, status: BidStatus, counterPrice?: number) => void;
  acceptCounter: (id: string) => void;
  sendQuote: (loadId: string, amount: number) => void;
  advanceLoad: (loadId: string) => void;
  addVehicle: (input: Omit<Vehicle, "id" | "status">) => void;
  setVehicleStatus: (id: string, status: Vehicle["status"]) => void;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  updateLoad: (id: string, patch: Partial<TransportLoad>) => void;
  addMember: (input: Omit<Member, "id" | "active">) => void;
  updateMember: (id: string, patch: Partial<Member>) => void;
  addConsolidatedLot: (input: Omit<ConsolidatedLot, "id" | "status">) => ConsolidatedLot;
  setConsolidatedLotStatus: (id: string, status: LotStatus) => void;
  toggleSaved: (lotId: string) => void;
  toggleCompare: (lotId: string) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function monthsBetween(fromDate: string, toDate: string): number {
  const days = (new Date(toDate).getTime() - new Date(fromDate).getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(1, Math.round(days / 30));
}

function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", state.theme === "dark");
    root.style.colorScheme = state.theme;
  }, [state.theme]);

  useEffect(() => {
    try {
      const persistedState = state.rememberSession
        ? state
        : { ...state, sessionId: null, role: null };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistedState));
    } catch {
      // Demo state simply won't persist when storage is unavailable.
    }
  }, [state]);

  const toast = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  function create<K extends CollectionKey>(key: K, item: CollectionItem<K>) {
    setState((current) => {
      const list = current[key] as CollectionItem<K>[];
      return { ...current, [key]: [item, ...list] } as AppState;
    });
  }

  function update<K extends CollectionKey>(key: K, id: string, patch: Partial<CollectionItem<K>>) {
    setState((current) => {
      const list = current[key] as CollectionItem<K>[];
      return {
        ...current,
        [key]: list.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      } as AppState;
    });
  }

  function patchLegacy<K extends LegacyCollectionKey>(
    key: K,
    id: string,
    patch: Partial<AppState[K][number]>,
  ) {
    setState((current) => {
      const list = current[key] as Array<{ id: string }>;
      return {
        ...current,
        [key]: list.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      } as AppState;
    });
  }

  function remove<K extends CollectionKey>(key: K, id: string) {
    setState((current) => {
      const list = current[key] as CollectionItem<K>[];
      return { ...current, [key]: list.filter((item) => item.id !== id) } as AppState;
    });
  }

  const value = useMemo<StoreValue>(() => {
    const sessionAccount = state.sessionId
      ? (state.accounts.find((account) => account.id === state.sessionId) ?? null)
      : null;

    let profile: RoleProfile | null = null;
    if (state.role) {
      const base = mock.roleProfiles[state.role];
      if (sessionAccount && sessionAccount.role === state.role) {
        profile = {
          ...base,
          person: sessionAccount.name,
          org: sessionAccount.org || base.org,
          place: sessionAccount.place || base.place,
        };
      } else {
        profile = base;
      }
    }

    const roleNotifications = state.notifications.filter(
      (item) => item.role === state.role || item.role === "all",
    );

    return {
      ...state,
      profile,
      sessionAccount,
      roleNotifications,
      unreadCount: roleNotifications.filter((item) => !item.read).length,
      toasts,
      toast,
      create,
      update,
      remove,
      patch: patchLegacy,
      makeId: nextId,
      toggleTheme: () =>
        setState((current) => ({ ...current, theme: current.theme === "dark" ? "light" : "dark" })),
      updateSettings: (patch) =>
        setState((current) => ({ ...current, settings: { ...current.settings, ...patch } })),
      updateFpoProfile: (patch) =>
        setState((current) => ({ ...current, fpoProfile: { ...current.fpoProfile, ...patch } })),
      updateAccount: (patch) =>
        setState((current) => ({
          ...current,
          accounts: current.accounts.map((account) =>
            account.id === current.sessionId ? { ...account, ...patch } : account,
          ),
        })),
      resetDemo: () => {
        setState((current) => ({
          ...initialState,
          theme: current.theme,
          accounts: current.accounts,
          sessionId: current.sessionId,
          role: current.role,
          settings: current.settings,
        }));
        toast("Demo data restored", "info");
      },
      login: (identifier, password, rememberSession) => {
        if (import.meta.env.PROD) {
          return { ok: false, error: "Demo authentication is disabled in production builds." };
        }

        const normalized = identifier.trim().toLowerCase();
        const normalizedPhone = normalizePhone(identifier);
        const account = state.accounts.find((item) => {
          const username = (item.username ?? item.email.split("@")[0]).toLowerCase();
          const loginId = (item.loginId ?? item.id).toLowerCase();
          return (
            item.email.toLowerCase() === normalized ||
            username === normalized ||
            loginId === normalized ||
            (normalizedPhone.length > 0 && normalizePhone(item.phone) === normalizedPhone)
          );
        });
        if (!account || account.password !== password) {
          return { ok: false, error: "Invalid identifier or password." };
        }
        setState((current) => ({
          ...current,
          sessionId: account.id,
          role: account.role,
          rememberSession,
          verificationCode: account.verified ? null : "123456",
        }));
        return { ok: true, account };
      },
      register: (input) => {
        if (import.meta.env.PROD) {
          return { ok: false, error: "Demo authentication is disabled in production builds." };
        }

        const email = input.email.trim().toLowerCase();
        if (state.accounts.some((item) => item.email.toLowerCase() === email)) {
          return { ok: false, error: "An account already exists with this email. Try signing in." };
        }
        const account: Account = {
          id: nextId(
            "ACC",
            state.accounts.map((item) => item.id),
          ),
          name: input.name.trim(),
          email,
          password: input.password,
          role: input.role,
          org: input.org.trim(),
          place: input.place.trim(),
          phone: input.phone.trim(),
          verified: false,
          onboarded: false,
          createdAt: mock.TODAY,
        };
        setState((current) => ({
          ...current,
          accounts: [...current.accounts, account],
          sessionId: account.id,
          role: input.role,
          verificationCode: "123456",
          settings: {
            ...current.settings,
            businessName: account.org,
            contactPhone: account.phone,
            address: account.place,
          },
        }));
        return { ok: true, account };
      },
      verifyEmail: (code) => {
        if (code.trim() !== (state.verificationCode ?? "123456")) return false;
        setState((current) => ({
          ...current,
          accounts: current.accounts.map((account) =>
            account.id === current.sessionId ? { ...account, verified: true } : account,
          ),
          verificationCode: null,
        }));
        return true;
      },
      resendVerification: () => {
        setState((current) => ({ ...current, verificationCode: "123456" }));
      },
      requestPasswordReset: (email) => {
        if (import.meta.env.PROD) {
          return { ok: false, error: "Demo authentication is disabled in production builds." };
        }

        const normalized = email.trim().toLowerCase();
        const account = state.accounts.find((item) => item.email.toLowerCase() === normalized);
        if (!account) return { ok: false, error: "No CropNest account found for this email." };
        const code = generateCode();
        setState((current) => ({ ...current, pendingReset: { email: normalized, code } }));
        return { ok: true, code };
      },
      resetPassword: (email, code, password) => {
        if (import.meta.env.PROD) {
          return { ok: false, error: "Demo authentication is disabled in production builds." };
        }

        const normalized = email.trim().toLowerCase();
        if (!state.pendingReset || state.pendingReset.email !== normalized) {
          return { ok: false, error: "Request a reset code for this email first." };
        }
        if (state.pendingReset.code !== code.trim())
          return { ok: false, error: "That reset code is not valid." };
        setState((current) => ({
          ...current,
          accounts: current.accounts.map((account) =>
            account.email.toLowerCase() === normalized ? { ...account, password } : account,
          ),
          pendingReset: null,
        }));
        return { ok: true };
      },
      completeOnboarding: (patch) => {
        setState((current) => ({
          ...current,
          accounts: current.accounts.map((account) =>
            account.id === current.sessionId
              ? {
                  ...account,
                  name: patch.name.trim() || account.name,
                  org: patch.org.trim() || account.org,
                  place: patch.place.trim() || account.place,
                  phone: patch.phone.trim() || account.phone,
                  onboarded: true,
                }
              : account,
          ),
          settings: {
            ...current.settings,
            businessName: patch.org.trim() || current.settings.businessName,
            contactPhone: patch.phone.trim() || current.settings.contactPhone,
            address: patch.place.trim() || current.settings.address,
          },
        }));
      },
      logout: () =>
        setState((current) => ({
          ...current,
          sessionId: null,
          role: null,
          verificationCode: null,
          pendingReset: null,
        })),
      addLot: (input) => {
        const lot: ProduceLot = {
          ...input,
          id: nextId(
            "LOT",
            state.lots.map((item) => item.id),
          ),
          district: "Mathura, UP",
          ownerName: mock.roleProfiles.farmer.person,
          ownerType: "farmer",
          verified: false,
          status: "ready",
          mine: true,
        };
        setState((current) => ({ ...current, lots: [lot, ...current.lots] }));
        return lot;
      },
      setLotStatus: (id, status) => {
        setState((current) => ({
          ...current,
          lots: current.lots.map((item) => (item.id === id ? { ...item, status } : item)),
        }));
      },
      acceptReceivedBid: (id) => {
        setState((current) => {
          const bid = current.bids.find((item) => item.id === id);
          if (!bid) return current;
          const lot = current.lots.find((item) => item.id === bid.lotId);
          const value = `₹${(bid.qtyQuintal * bid.pricePerQuintal).toLocaleString("en-IN")}`;
          const order: Order = {
            id: nextId(
              "ORD",
              current.orders.map((item) => item.id),
            ),
            crop: bid.crop,
            qtyQuintal: bid.qtyQuintal,
            pricePerQuintal: bid.pricePerQuintal,
            buyerOrg: bid.buyerOrg,
            farmerName: mock.roleProfiles.farmer.person,
            status: "confirmed",
            eta: "Pickup in 3 days",
            progress: 10,
            steps: [
              {
                label: "Bid accepted",
                note: `₹${bid.pricePerQuintal}/qtl for ${bid.qtyQuintal} qtl`,
                done: true,
              },
              { label: "Payment in escrow", note: `Simulated · ${value}`, done: true },
              { label: "Transport assigned", note: "Awaiting transporter", done: false },
              {
                label: "Picked up",
                note: lot ? `${lot.village}, ${lot.district}` : "Farm gate",
                done: false,
              },
              { label: "Delivered", note: bid.buyerOrg, done: false },
            ],
          };
          return {
            ...current,
            bids: current.bids.map((item) =>
              item.id === id ? { ...item, status: "accepted" } : item,
            ),
            orders: [order, ...current.orders],
          };
        });
      },
      bookStorage: (input) => {
        const facility = state.facilities.find((item) => item.id === input.facilityId);
        if (!facility) return undefined;
        const months = monthsBetween(input.fromDate, input.toDate);
        const booking: Booking = {
          id: nextId(
            "BKG",
            state.bookings.map((item) => item.id),
          ),
          facilityId: facility.id,
          facilityName: facility.name,
          lotId: input.lotId,
          crop: input.crop,
          qtyQuintal: input.qtyQuintal,
          fromDate: input.fromDate,
          toDate: input.toDate,
          status: "pending",
          amount: input.qtyQuintal * facility.ratePerQuintalMonth * months,
          requestedBy: state.role ? mock.roleProfiles[state.role].person : "Demo user",
          createdAt: mock.TODAY,
          mine: true,
        };
        setState((current) => ({ ...current, bookings: [booking, ...current.bookings] }));
        return booking;
      },
      setBookingStatus: (id, status) => {
        setState((current) => ({
          ...current,
          bookings: current.bookings.map((item) => (item.id === id ? { ...item, status } : item)),
        }));
      },
      placeBid: (input) => {
        const lot = state.lots.find((item) => item.id === input.lotId);
        const bid: Bid = {
          id: nextId(
            "BID",
            state.bids.map((item) => item.id),
          ),
          lotId: input.lotId,
          crop: lot?.crop ?? "wheat",
          qtyQuintal: input.qtyQuintal,
          pricePerQuintal: input.pricePerQuintal,
          buyerName: mock.roleProfiles.buyer.person,
          buyerOrg: mock.roleProfiles.buyer.org,
          location: mock.roleProfiles.buyer.place,
          status: "pending",
          message: input.message,
          time: "Just now",
          myBid: true,
        };
        setState((current) => ({ ...current, bids: [bid, ...current.bids] }));
      },
      addBid: (bid) => {
        setState((current) => ({ ...current, bids: [bid, ...current.bids] }));
      },
      updateBid: (id, status, counterPrice) => {
        setState((current) => ({
          ...current,
          bids: current.bids.map((item) =>
            item.id === id
              ? { ...item, status, counterPrice: counterPrice ?? item.counterPrice }
              : item,
          ),
        }));
      },
      acceptCounter: (id) => {
        setState((current) => {
          const bid = current.bids.find((item) => item.id === id);
          if (!bid) return current;
          const price = bid.counterPrice ?? bid.pricePerQuintal;
          const value = `₹${(bid.qtyQuintal * price).toLocaleString("en-IN")}`;
          const order: Order = {
            id: nextId(
              "ORD",
              current.orders.map((item) => item.id),
            ),
            crop: bid.crop,
            qtyQuintal: bid.qtyQuintal,
            pricePerQuintal: price,
            buyerOrg: mock.roleProfiles.buyer.org,
            farmerName: "Mathura Kisan Producer Co.",
            status: "confirmed",
            eta: "Pickup in 3 days",
            progress: 10,
            steps: [
              {
                label: "Counter accepted",
                note: `₹${price}/qtl for ${bid.qtyQuintal} qtl`,
                done: true,
              },
              { label: "Payment in escrow", note: `Simulated · ${value}`, done: true },
              { label: "Transport assigned", note: "Awaiting transporter", done: false },
              { label: "Picked up", note: "Aggregation centre, Mathura", done: false },
              { label: "Delivered", note: mock.roleProfiles.buyer.org, done: false },
            ],
          };
          return {
            ...current,
            bids: current.bids.map((item) =>
              item.id === id ? { ...item, status: "accepted" } : item,
            ),
            orders: [order, ...current.orders],
          };
        });
      },
      sendQuote: (loadId, amount) => {
        setState((current) => ({
          ...current,
          loads: current.loads.map((item) =>
            item.id === loadId ? { ...item, status: "quoted", quote: amount } : item,
          ),
        }));
      },
      advanceLoad: (loadId) => {
        setState((current) => ({
          ...current,
          loads: current.loads.map((item) => {
            if (item.id !== loadId) return item;
            if (item.status === "quoted") {
              return {
                ...item,
                status: "accepted",
                progress: 10,
                milestones: [
                  { label: "Quote accepted", time: "Now · Shipper confirmed", done: true },
                  {
                    label: "Pickup confirmed",
                    time: `Scheduled ${shortDate(item.pickupDate)}`,
                    done: false,
                  },
                  { label: "In transit", time: "Simulated tracking", done: false },
                  { label: "Delivered", time: "Proof of delivery", done: false },
                ],
              };
            }
            if (item.status === "accepted") {
              return {
                ...item,
                status: "in_transit",
                progress: 45,
                milestones: (item.milestones ?? []).map((milestone, index) => ({
                  ...milestone,
                  done: index <= 1,
                })),
              };
            }
            if (item.status === "in_transit") {
              return {
                ...item,
                status: "delivered",
                progress: 100,
                milestones: (item.milestones ?? []).map((milestone) => ({
                  ...milestone,
                  done: true,
                })),
              };
            }
            return item;
          }),
        }));
      },
      addVehicle: (input) => {
        const vehicle: Vehicle = {
          ...input,
          id: nextId(
            "V",
            state.vehicles.map((item) => item.id),
          ),
          status: "available",
        };
        setState((current) => ({ ...current, vehicles: [vehicle, ...current.vehicles] }));
      },
      setVehicleStatus: (id, status) => {
        setState((current) => ({
          ...current,
          vehicles: current.vehicles.map((item) => (item.id === id ? { ...item, status } : item)),
        }));
      },
      updateVehicle: (id, patch) => {
        setState((current) => ({
          ...current,
          vehicles: current.vehicles.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      updateLoad: (id, patch) => {
        setState((current) => ({
          ...current,
          loads: current.loads.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addMember: (input) => {
        const member: Member = {
          ...input,
          id: nextId(
            "M",
            state.members.map((item) => item.id),
          ),
          active: true,
        };
        setState((current) => ({ ...current, members: [member, ...current.members] }));
      },
      updateMember: (id, patch) => {
        setState((current) => ({
          ...current,
          members: current.members.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addConsolidatedLot: (input) => {
        const lot: ConsolidatedLot = {
          ...input,
          id: nextId(
            "CL",
            state.fpoLots.map((item) => item.id),
          ),
          status: "listed",
        };
        setState((current) => ({ ...current, fpoLots: [lot, ...current.fpoLots] }));
        return lot;
      },
      setConsolidatedLotStatus: (id, status) => {
        setState((current) => ({
          ...current,
          fpoLots: current.fpoLots.map((item) => (item.id === id ? { ...item, status } : item)),
        }));
      },
      toggleSaved: (lotId) => {
        setState((current) => ({
          ...current,
          savedLotIds: current.savedLotIds.includes(lotId)
            ? current.savedLotIds.filter((item) => item !== lotId)
            : [...current.savedLotIds, lotId],
        }));
      },
      toggleCompare: (lotId) => {
        setState((current) => ({
          ...current,
          compareLotIds: current.compareLotIds.includes(lotId)
            ? current.compareLotIds.filter((item) => item !== lotId)
            : [...current.compareLotIds, lotId].slice(-4),
        }));
      },
      markRead: (id) => {
        setState((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        }));
      },
      markAllRead: () => {
        setState((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            item.role === current.role || item.role === "all" ? { ...item, read: true } : item,
          ),
        }));
      },
    };
  }, [state, toasts, toast]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside AppProvider");
  return context;
}

export type { Order, TransportLoad };
