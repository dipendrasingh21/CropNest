import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";

const facilityInclude = {
  storageType: { select: { id: true, name: true, slug: true } },
  owner: { select: { id: true, userId: true, businessName: true } },
} as const;

export async function listAdminFacilitiesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize ?? 20)));
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const verificationStatus =
      typeof req.query.verificationStatus === "string" ? req.query.verificationStatus : undefined;
    const where: Prisma.StorageFacilityWhereInput = {
      ...(status ? { status: status as never } : {}),
      ...(verificationStatus ? { verificationStatus: verificationStatus as never } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.storageFacility.findMany({
        where,
        include: facilityInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.storageFacility.count({ where }),
    ]);
    sendSuccess(res, { items, total, page, pageSize });
  } catch (error) {
    next(error);
  }
}

export async function getAdminFacilityController(req: Request, res: Response, next: NextFunction) {
  try {
    const facility = await prisma.storageFacility.findUnique({
      where: { id: req.params.facilityId! },
      include: facilityInclude,
    });
    if (!facility) throw new AppError("Facility not found", { code: "NOT_FOUND", statusCode: 404 });
    sendSuccess(res, facility);
  } catch (error) {
    next(error);
  }
}

export async function updateAdminFacilityController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const facility = await prisma.storageFacility.findUnique({
      where: { id: req.params.facilityId! },
      select: { id: true },
    });
    if (!facility) throw new AppError("Facility not found", { code: "NOT_FOUND", statusCode: 404 });
    const updated = await prisma.storageFacility.update({
      where: { id: facility.id },
      data: req.body,
      include: facilityInclude,
    });
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}
