import { Router } from "express";
import {
  farmCreateSchema,
  farmPlotCreateSchema,
  farmPlotUpdateSchema,
  farmUpdateSchema,
  farmerProfileUpdateSchema,
  produceLotCreateSchema,
  produceLotUpdateSchema,
  produceLotStatusSchema,
} from "@scs/validation";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import { smartRateSchema } from "@scs/validation";
import {
  createFarmController,
  createPlotController,
  deleteFarmController,
  deletePlotController,
  getFarmerProfileController,
  getFarmController,
  getPlotController,
  listFarmsController,
  listPlotsController,
  updateFarmerProfileController,
  updateFarmController,
  updatePlotController,
  createProduceLotController,
  deleteProduceLotController,
  getCropController,
  getProduceLotController,
  listCropVarietiesController,
  listCropsController,
  listGradesController,
  listProduceLotsController,
  updateProduceLotController,
  updateProduceLotStatusController,
} from "./farmer.controller";
import { getSmartRateController } from "../smart-rate/smart-rate.controller";

export const farmerRouter = Router();
farmerRouter.use(authMiddleware, requireRole("FARMER"));

farmerRouter.get("/profile", getFarmerProfileController);
farmerRouter.put(
  "/profile",
  validateBody(farmerProfileUpdateSchema),
  updateFarmerProfileController,
);

farmerRouter.get("/farms", listFarmsController);
farmerRouter.post("/farms", validateBody(farmCreateSchema), createFarmController);
farmerRouter.get("/farms/:farmId", getFarmController);
farmerRouter.put("/farms/:farmId", validateBody(farmUpdateSchema), updateFarmController);
farmerRouter.patch("/farms/:farmId", validateBody(farmUpdateSchema), updateFarmController);
farmerRouter.delete("/farms/:farmId", deleteFarmController);

farmerRouter.get("/farms/:farmId/plots", listPlotsController);
farmerRouter.post("/farms/:farmId/plots", validateBody(farmPlotCreateSchema), createPlotController);
farmerRouter.get("/farms/:farmId/plots/:plotId", getPlotController);
farmerRouter.put(
  "/farms/:farmId/plots/:plotId",
  validateBody(farmPlotUpdateSchema),
  updatePlotController,
);
farmerRouter.patch(
  "/farms/:farmId/plots/:plotId",
  validateBody(farmPlotUpdateSchema),
  updatePlotController,
);
farmerRouter.delete("/farms/:farmId/plots/:plotId", deletePlotController);

farmerRouter.get("/crops", listCropsController);
farmerRouter.get("/crops/:cropId", getCropController);
farmerRouter.get("/crops/:cropId/varieties", listCropVarietiesController);
farmerRouter.get("/grades", listGradesController);
farmerRouter.post("/smart-rate", validateBody(smartRateSchema), getSmartRateController);
farmerRouter.get("/produce-lots", listProduceLotsController);
farmerRouter.post(
  "/produce-lots",
  validateBody(produceLotCreateSchema),
  createProduceLotController,
);
farmerRouter.get("/produce-lots/:lotId", getProduceLotController);
farmerRouter.patch(
  "/produce-lots/:lotId",
  validateBody(produceLotUpdateSchema),
  updateProduceLotController,
);
farmerRouter.patch(
  "/produce-lots/:lotId/status",
  validateBody(produceLotStatusSchema),
  updateProduceLotStatusController,
);
farmerRouter.delete("/produce-lots/:lotId", deleteProduceLotController);
