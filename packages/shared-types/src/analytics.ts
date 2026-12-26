export interface FarmerAnalyticsDto {
  farmerId: string;
  produce: {
    totalLots: number;
    totalQuantityKg: number;
    storedKg: number;
    activeLots: number;
  };
  storage: {
    activeBookings: number;
    totalBookedKg: number;
    totalStorageSpend: string;
  };
  sales: {
    completedOrders: number;
    grossRevenue: string;
    totalSoldKg: number;
    avgPricePerKg: string;
  };
  quality: {
    activeAlerts: number;
    openDisputes: number;
  };
}

export interface StorageOwnerAnalyticsDto {
  ownerId: string;
  facilities: {
    totalFacilities: number;
    totalChambers: number;
    totalCapacityKg: number;
  };
  occupancy: {
    utilizedCapacityKg: number;
    occupancyPercentage: number;
    availableChambers: number;
    fullChambers: number;
  };
  bookings: {
    activeBookings: number;
    pendingBookings: number;
    completedBookings: number;
  };
  revenue: {
    totalRevenue: string;
  };
  iotHealth: {
    activeDevices: number;
    openAlerts: number;
    criticalAlerts: number;
  };
}

export interface PlatformAnalyticsDto {
  users: {
    totalUsers: number;
    farmers: number;
    buyers: number;
    storageOwners: number;
    transporters: number;
  };
  storage: {
    totalFacilities: number;
    totalCapacityKg: number;
    occupiedCapacityKg: number;
    globalUtilizationRate: number;
  };
  marketplace: {
    activeListings: number;
    completedOrders: number;
    platformGmv: string;
    openDisputes: number;
  };
  coldChain: {
    activeDevices: number;
    activeAlerts: number;
  };
}

export interface AnalyticsQueryParams {
  startDate?: string;
  endDate?: string;
  farmerId?: string;
  facilityId?: string;
}
