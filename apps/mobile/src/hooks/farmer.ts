import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createFarm,
  createFarmPlot,
  deleteFarm,
  deleteFarmPlot,
  createProduceLot,
  deleteProduceLot,
  getFarmerCrop,
  getFarmerCropVarieties,
  getFarmerCrops,
  getFarmerGrades,
  getFarmerProfile,
  getFarm,
  getFarmPlot,
  getFarmPlots,
  getFarms,
  getProduceLot,
  getProduceLots,
  updateFarmerProfile,
  updateFarm,
  updateFarmPlot,
  updateProduceLot,
  updateProduceLotStatus,
} from "../services/api/farmer";

export const farmerQueryKeys = {
  profile: ["farmer", "profile"] as const,
  farms: ["farmer", "farms"] as const,
  farm: (farmId: string) => ["farmer", "farms", farmId] as const,
  plots: (farmId: string) => ["farmer", "farms", farmId, "plots"] as const,
  plot: (farmId: string, plotId: string) => ["farmer", "farms", farmId, "plots", plotId] as const,
  crops: ["farmer", "crops"] as const,
  crop: (cropId: string) => ["farmer", "crops", cropId] as const,
  varieties: (cropId: string) => ["farmer", "crops", cropId, "varieties"] as const,
  grades: ["farmer", "grades"] as const,
  produceLots: ["farmer", "produce-lots"] as const,
  produceLot: (lotId: string) => ["farmer", "produce-lots", lotId] as const,
};

export function useFarmerCropsQuery() {
  return useQuery({
    queryKey: farmerQueryKeys.crops,
    queryFn: getFarmerCrops,
    meta: { requiresAuth: true },
  });
}

export function useFarmerCropQuery(cropId: string) {
  return useQuery({
    queryKey: farmerQueryKeys.crop(cropId),
    queryFn: () => getFarmerCrop(cropId),
    meta: { requiresAuth: true },
  });
}

export function useFarmerCropVarietiesQuery(cropId: string) {
  return useQuery({
    queryKey: farmerQueryKeys.varieties(cropId),
    queryFn: () => getFarmerCropVarieties(cropId),
    enabled: Boolean(cropId),
    meta: { requiresAuth: true },
  });
}

export function useFarmerGradesQuery() {
  return useQuery({
    queryKey: farmerQueryKeys.grades,
    queryFn: getFarmerGrades,
    meta: { requiresAuth: true },
  });
}

export function useProduceLotsQuery() {
  return useQuery({
    queryKey: farmerQueryKeys.produceLots,
    queryFn: getProduceLots,
    meta: { requiresAuth: true },
  });
}

export function useProduceLotQuery(lotId: string) {
  return useQuery({
    queryKey: farmerQueryKeys.produceLot(lotId),
    queryFn: () => getProduceLot(lotId),
    enabled: Boolean(lotId),
    meta: { requiresAuth: true },
  });
}

export function useCreateProduceLotMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProduceLot,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: farmerQueryKeys.produceLots }),
  });
}

export function useUpdateProduceLotMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      lotId,
      input,
    }: {
      lotId: string;
      input: Parameters<typeof updateProduceLot>[1];
    }) => updateProduceLot(lotId, input),
    onSuccess: (lot) => {
      queryClient.setQueryData(farmerQueryKeys.produceLot(lot.id), lot);
      void queryClient.invalidateQueries({ queryKey: farmerQueryKeys.produceLots });
    },
  });
}

export function useDeleteProduceLotMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProduceLot,
    onSuccess: (_result, lotId) => {
      queryClient.removeQueries({ queryKey: farmerQueryKeys.produceLot(lotId) });
      void queryClient.invalidateQueries({ queryKey: farmerQueryKeys.produceLots });
    },
  });
}

export function useUpdateProduceLotStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      lotId,
      input,
    }: {
      lotId: string;
      input: Parameters<typeof updateProduceLotStatus>[1];
    }) => updateProduceLotStatus(lotId, input),
    onSuccess: (lot) => {
      queryClient.setQueryData(farmerQueryKeys.produceLot(lot.id), lot);
      void queryClient.invalidateQueries({ queryKey: farmerQueryKeys.produceLots });
    },
  });
}

export function useFarmerProfileQuery() {
  return useQuery({
    queryKey: farmerQueryKeys.profile,
    queryFn: getFarmerProfile,
    meta: { requiresAuth: true },
  });
}

export function useUpdateFarmerProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateFarmerProfile,
    onSuccess: (profile) => queryClient.setQueryData(farmerQueryKeys.profile, profile),
  });
}

export function useFarmsQuery() {
  return useQuery({
    queryKey: farmerQueryKeys.farms,
    queryFn: getFarms,
    meta: { requiresAuth: true },
  });
}

export function useCreateFarmMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createFarm,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: farmerQueryKeys.farms }),
  });
}

export function useFarmQuery(farmId: string) {
  return useQuery({
    queryKey: farmerQueryKeys.farm(farmId),
    queryFn: () => getFarm(farmId),
    meta: { requiresAuth: true },
  });
}

export function useUpdateFarmMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ farmId, input }: { farmId: string; input: Parameters<typeof updateFarm>[1] }) =>
      updateFarm(farmId, input),
    onSuccess: (farm) => {
      queryClient.setQueryData(farmerQueryKeys.farm(farm.id), farm);
      void queryClient.invalidateQueries({ queryKey: farmerQueryKeys.farms });
    },
  });
}

export function useDeleteFarmMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteFarm,
    onSuccess: (_result, farmId) => {
      queryClient.removeQueries({ queryKey: farmerQueryKeys.farm(farmId) });
      void queryClient.invalidateQueries({ queryKey: farmerQueryKeys.farms });
    },
  });
}

export function useFarmPlotsQuery(farmId: string) {
  return useQuery({
    queryKey: farmerQueryKeys.plots(farmId),
    queryFn: () => getFarmPlots(farmId),
    meta: { requiresAuth: true },
  });
}

export function useCreateFarmPlotMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      farmId,
      input,
    }: {
      farmId: string;
      input: Parameters<typeof createFarmPlot>[1];
    }) => createFarmPlot(farmId, input),
    onSuccess: (_plot, variables) =>
      queryClient.invalidateQueries({ queryKey: farmerQueryKeys.plots(variables.farmId) }),
  });
}

export function useFarmPlotQuery(farmId: string, plotId: string) {
  return useQuery({
    queryKey: farmerQueryKeys.plot(farmId, plotId),
    queryFn: () => getFarmPlot(farmId, plotId),
    meta: { requiresAuth: true },
  });
}

export function useUpdateFarmPlotMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      farmId,
      plotId,
      input,
    }: {
      farmId: string;
      plotId: string;
      input: Parameters<typeof updateFarmPlot>[2];
    }) => updateFarmPlot(farmId, plotId, input),
    onSuccess: (plot, variables) => {
      queryClient.setQueryData(farmerQueryKeys.plot(variables.farmId, plot.id), plot);
      void queryClient.invalidateQueries({ queryKey: farmerQueryKeys.plots(variables.farmId) });
    },
  });
}

export function useDeleteFarmPlotMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ farmId, plotId }: { farmId: string; plotId: string }) =>
      deleteFarmPlot(farmId, plotId),
    onSuccess: (_result, variables) => {
      queryClient.removeQueries({
        queryKey: farmerQueryKeys.plot(variables.farmId, variables.plotId),
      });
      void queryClient.invalidateQueries({ queryKey: farmerQueryKeys.plots(variables.farmId) });
    },
  });
}
