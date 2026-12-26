import type {
  CreateFarmPlotRequest,
  CreateFarmRequest,
  CreateProduceLotRequest,
  CropDto,
  CropVarietyDto,
  FarmDto,
  FarmerProfileDto,
  FarmPlotDto,
  GradeDto,
  ProduceLotDto,
  ProduceLotListResponse,
  UpdateFarmPlotRequest,
  UpdateFarmRequest,
  UpdateFarmerProfileRequest,
  UpdateProduceLotStatusRequest,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) {
    throw new Error("Farmer request was not successful");
  }
  return response.data.data;
}

export function getFarmerProfile(): Promise<FarmerProfileDto> {
  return unwrap(apiClient.get<ApiResponse<FarmerProfileDto>>("/farmer/profile"));
}

export function updateFarmerProfile(input: UpdateFarmerProfileRequest): Promise<FarmerProfileDto> {
  return unwrap(apiClient.put<ApiResponse<FarmerProfileDto>>("/farmer/profile", input));
}

export function getFarms(): Promise<FarmDto[]> {
  return unwrap(apiClient.get<ApiResponse<FarmDto[]>>("/farmer/farms"));
}

export function createFarm(input: CreateFarmRequest): Promise<FarmDto> {
  return unwrap(apiClient.post<ApiResponse<FarmDto>>("/farmer/farms", input));
}

export function getFarm(farmId: string): Promise<FarmDto> {
  return unwrap(apiClient.get<ApiResponse<FarmDto>>(`/farmer/farms/${farmId}`));
}

export function updateFarm(farmId: string, input: UpdateFarmRequest): Promise<FarmDto> {
  return unwrap(apiClient.put<ApiResponse<FarmDto>>(`/farmer/farms/${farmId}`, input));
}

export function deleteFarm(farmId: string): Promise<{ deleted: true }> {
  return unwrap(apiClient.delete<ApiResponse<{ deleted: true }>>(`/farmer/farms/${farmId}`));
}

export function getFarmPlots(farmId: string): Promise<FarmPlotDto[]> {
  return unwrap(apiClient.get<ApiResponse<FarmPlotDto[]>>(`/farmer/farms/${farmId}/plots`));
}

export function createFarmPlot(farmId: string, input: CreateFarmPlotRequest): Promise<FarmPlotDto> {
  return unwrap(apiClient.post<ApiResponse<FarmPlotDto>>(`/farmer/farms/${farmId}/plots`, input));
}

export function getFarmPlot(farmId: string, plotId: string): Promise<FarmPlotDto> {
  return unwrap(apiClient.get<ApiResponse<FarmPlotDto>>(`/farmer/farms/${farmId}/plots/${plotId}`));
}

export function updateFarmPlot(
  farmId: string,
  plotId: string,
  input: UpdateFarmPlotRequest,
): Promise<FarmPlotDto> {
  return unwrap(
    apiClient.put<ApiResponse<FarmPlotDto>>(`/farmer/farms/${farmId}/plots/${plotId}`, input),
  );
}

export function deleteFarmPlot(farmId: string, plotId: string): Promise<{ deleted: true }> {
  return unwrap(
    apiClient.delete<ApiResponse<{ deleted: true }>>(`/farmer/farms/${farmId}/plots/${plotId}`),
  );
}

export function getFarmerCrops(): Promise<CropDto[]> {
  return unwrap(apiClient.get<ApiResponse<CropDto[]>>("/farmer/crops"));
}

export function getFarmerCrop(cropId: string): Promise<CropDto> {
  return unwrap(apiClient.get<ApiResponse<CropDto>>(`/farmer/crops/${cropId}`));
}

export function getFarmerCropVarieties(cropId: string): Promise<CropVarietyDto[]> {
  return unwrap(apiClient.get<ApiResponse<CropVarietyDto[]>>(`/farmer/crops/${cropId}/varieties`));
}

export function getFarmerGrades(): Promise<GradeDto[]> {
  return unwrap(apiClient.get<ApiResponse<GradeDto[]>>("/farmer/grades"));
}

export function getProduceLots(): Promise<ProduceLotListResponse> {
  return unwrap(apiClient.get<ApiResponse<ProduceLotListResponse>>("/farmer/produce-lots"));
}

export function getProduceLot(lotId: string): Promise<ProduceLotDto> {
  return unwrap(apiClient.get<ApiResponse<ProduceLotDto>>(`/farmer/produce-lots/${lotId}`));
}

export function createProduceLot(input: CreateProduceLotRequest): Promise<ProduceLotDto> {
  return unwrap(apiClient.post<ApiResponse<ProduceLotDto>>("/farmer/produce-lots", input));
}

export function updateProduceLot(
  lotId: string,
  input: CreateProduceLotRequest,
): Promise<ProduceLotDto> {
  return unwrap(
    apiClient.patch<ApiResponse<ProduceLotDto>>(`/farmer/produce-lots/${lotId}`, input),
  );
}

export function deleteProduceLot(lotId: string): Promise<{ deleted: true }> {
  return unwrap(apiClient.delete<ApiResponse<{ deleted: true }>>(`/farmer/produce-lots/${lotId}`));
}

export function updateProduceLotStatus(
  lotId: string,
  input: UpdateProduceLotStatusRequest,
): Promise<ProduceLotDto> {
  return unwrap(
    apiClient.patch<ApiResponse<ProduceLotDto>>(`/farmer/produce-lots/${lotId}/status`, input),
  );
}
