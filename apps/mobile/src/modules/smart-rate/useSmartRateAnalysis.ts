import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "../../stores/auth.store";
import { analyzeSmartRate } from "../../services/api/smartRate";
import type { SmartRateAnalyzeRequest } from "./types";

export function useSmartRateAnalysis() {
  return useMutation({
    mutationFn: (input: SmartRateAnalyzeRequest) => analyzeSmartRate(input),
    onError: (error: unknown) => {
      if ((error as { status?: number })?.status === 401) {
        useAuthStore.getState().clearSession();
      }
    },
  });
}
