import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { farmerService } from "../src/modules/farmers/farmer.service";

describe("REAL DATABASE PRODUCE LOT - create and movement history", () => {
  it("creates an owned lot and its CREATED movement atomically", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const farmerId = `lot-test-farmer-${suffix}`;
    const cropId = `lot-test-crop-${suffix}`;
    let lotId: string | undefined;

    try {
      await prisma.user.create({ data: { id: farmerId, name: "Lot Test Farmer", role: "FARMER" } });
      await prisma.crop.create({ data: { id: cropId, name: "Lot Test Crop", slug: cropId } });

      const lot = await farmerService.createProduceLot(farmerId, {
        cropId,
        originalQuantityKg: 50,
        estimatedValue: 1250,
      });
      expect(lot).not.toBeNull();
      if (!lot) return;
      lotId = lot.id;

      expect(lot.farmerId).toBe(farmerId);
      expect(lot.status).toBe("CREATED");
      expect(lot.originalQuantityKg).toBe("50");

      const movements = await prisma.lotMovement.findMany({ where: { lotId } });
      expect(movements).toHaveLength(1);
      expect(movements[0]).toMatchObject({ type: "CREATED", quantityKg: new Prisma.Decimal(50) });
    } finally {
      if (lotId) await prisma.lotMovement.deleteMany({ where: { lotId } });
      if (lotId) await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({ where: { id: farmerId } });
    }
  });
});
