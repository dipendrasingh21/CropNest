import { useQuery } from "@tanstack/react-query";
import type { AnalyticsQueryParams } from "@scs/shared-types";
import { fetchFarmerAnalytics } from "../services/api/analytics";

export const analyticsQueryKeys = {
  all: ["analytics"] as const,
  farmer: (params?: AnalyticsQueryParams) => ["analytics", "farmer", params] as const,
};

export function useFarmerAnalyticsQuery(params?: AnalyticsQueryParams) {
  return useQuery({
    queryKey: analyticsQueryKeys.farmer(params),
    queryFn: () => fetchFarmerAnalytics(params),
    meta: { requiresAuth: true },
  });
}
