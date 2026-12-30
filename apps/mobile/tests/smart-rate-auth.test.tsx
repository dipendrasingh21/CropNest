import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { analyzeSmartRate } from "../src/services/api/smartRate";
import { useSmartRateAnalysis } from "../src/modules/smart-rate/useSmartRateAnalysis";

const mockPost = jest.fn();
const mockClearSession = jest.fn();
let testQueryClient: QueryClient;

jest.mock("../src/api", () => ({
  apiClient: { post: (...args: unknown[]) => mockPost(...args) },
}));
jest.mock("../src/stores/auth.store", () => ({
  useAuthStore: {
    getState: () => ({ clearSession: mockClearSession }),
  },
}));

function createWrapper(): React.ComponentType<{ children: React.ReactNode }> {
  testQueryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  return ({ children }) => (
    <QueryClientProvider client={testQueryClient}>{children}</QueryClientProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  testQueryClient?.clear();
});

describe("Smart Rate API and session handling", () => {
  it("posts the real lot analysis payload to STEP 56", async () => {
    mockPost.mockResolvedValue({
      data: {
        success: true,
        data: { lotId: "lot-1", decision: { recommendation: "INSUFFICIENT_DATA" } },
      },
    });

    await analyzeSmartRate({ lotId: "lot-1", durationDays: 30, storageFacilityId: "facility-1" });

    expect(mockPost).toHaveBeenCalledWith("/farmer/smart-rate/analyze", {
      lotId: "lot-1",
      durationDays: 30,
      storageFacilityId: "facility-1",
    });
  });

  it("clears the farmer session after the final unauthorized response", async () => {
    mockPost.mockRejectedValue({ status: 401 });
    const hook = renderHook(() => useSmartRateAnalysis(), { wrapper: createWrapper() });

    await act(async () => {
      await hook.result.current
        .mutateAsync({ lotId: "lot-1", durationDays: 30 })
        .catch(() => undefined);
    });

    hook.unmount();
    testQueryClient.clear();

    expect(mockPost).toHaveBeenCalledWith("/farmer/smart-rate/analyze", {
      lotId: "lot-1",
      durationDays: 30,
    });
    expect(mockClearSession).toHaveBeenCalledTimes(1);
  });
});
