import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { farmerService } from "../src/modules/farmers/farmer.service";

describe("REAL DATABASE FARM RELATIONSHIPS", () => {
  it("persists an owned farm, plot, and produce lot relationship", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const farmerId = `farm-test-farmer-${suffix}`;
    const cropId = `farm-test-crop-${suffix}`;
    let farmId: string | undefined;
    let plotId: string | undefined;
    let lotId: string | undefined;

    try {
      await prisma.user.create({
        data: { id: farmerId, name: "Farm Test Farmer", role: "FARMER" },
      });
      await prisma.crop.create({ data: { id: cropId, name: "Farm Test Crop", slug: cropId } });

      const farm = await farmerService.createFarm(farmerId, {
        name: `Farm ${suffix}`,
        totalArea: 12,
        areaUnit: "acre",
      });
      expect(farm).not.toBeNull();
      if (!farm) return;
      farmId = farm.id;

      const plot = await farmerService.createPlot(farmerId, farm.id, {
        name: "North plot",
        area: 5,
        areaUnit: "acre",
      });
      expect(plot).not.toBeNull();
      if (!plot) return;
      plotId = plot.id;

      const lot = await farmerService.createProduceLot(farmerId, {
        cropId,
        farmId: farm.id,
        originalQuantityKg: 80,
      });
      expect(lot).not.toBeNull();
      if (!lot) return;
      lotId = lot.id;

      const persisted = await prisma.farm.findUnique({
        where: { id: farm.id },
        include: { plots: true, produceLots: true },
      });
      expect(persisted?.plots).toHaveLength(1);
      expect(persisted?.plots[0]?.id).toBe(plot.id);
      expect(persisted?.produceLots[0]?.id).toBe(lot.id);
      expect(persisted?.produceLots[0]?.farmerId).toBe(farmerId);
    } finally {
      if (lotId) await prisma.lotMovement.deleteMany({ where: { lotId } });
      if (lotId) await prisma.produceLot.deleteMany({ where: { id: lotId } });
      if (plotId) await prisma.farmPlot.deleteMany({ where: { id: plotId } });
      if (farmId) await prisma.farm.deleteMany({ where: { id: farmId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({ where: { id: farmerId } });
    }
  });
});
