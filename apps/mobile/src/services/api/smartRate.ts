import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";
import type {
  SmartRateAnalysisResponse,
  SmartRateAnalyzeRequest,
} from "../../modules/smart-rate/types";

export async function analyzeSmartRate(
  input: SmartRateAnalyzeRequest,
): Promise<SmartRateAnalysisResponse> {
  const response = await apiClient.post<ApiResponse<SmartRateAnalysisResponse>>(
    "/farmer/smart-rate/analyze",
    input,
  );
  if (!response.data.success) {
    throw new Error(response.data.error.message || "Smart Rate analysis failed");
  }
  return response.data.data;
}
