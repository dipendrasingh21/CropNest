import type { UserRole } from "@scs/shared-types";
import { VerificationStatus } from "@prisma/client";
import { AppError } from "../../common/errors/app-error";
import { prisma } from "../../lib/prisma";
import { immutableAuditLogService } from "../audit-logs/immutable-audit-log.service";

type ReviewStatus = Exclude<VerificationStatus, "PENDING">;
type ReviewInput = {
  status: ReviewStatus;
  documentType: string;
  reviewNotes?: string;
  auditReason: string;
};

const transitions: Record<ReviewStatus, readonly ReviewStatus[]> = {
  UNVERIFIED: ["IN_REVIEW"],
  IN_REVIEW: ["NEEDS_RESUBMISSION", "VERIFIED", "EXPIRED", "REJECTED"],
  NEEDS_RESUBMISSION: ["IN_REVIEW"],
  VERIFIED: ["EXPIRED"],
  EXPIRED: ["IN_REVIEW"],
  REJECTED: ["IN_REVIEW"],
};

function assertReviewer(actor: { role: UserRole }) {
  if (actor.role !== "SUPER_ADMIN" && actor.role !== "VERIFICATION_OFFICER") {
    throw new AppError("Verification Officer access required", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }
}

export const verificationService = {
  async review(
    actor: { userId: string; role: UserRole },
    userId: string,
    input: ReviewInput,
    metadata: { ipAddress?: string; userAgent?: string },
  ) {
    assertReviewer(actor);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, verificationStatus: true },
    });
    if (!user) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (!transitions[user.verificationStatus as ReviewStatus]?.includes(input.status)) {
      throw new AppError(
        `Invalid verification transition from ${user.verificationStatus} to ${input.status}`,
        { code: "INVALID_VERIFICATION_TRANSITION", statusCode: 409 },
      );
    }
    if (input.status === "VERIFIED") {
      const verifiedDocument = await prisma.document.findFirst({
        where: { userId, verificationStatus: "VERIFIED" },
        select: { id: true },
      });
      if (!verifiedDocument) {
        throw new AppError("A verified evidence document is required", {
          code: "VERIFIED_DOCUMENT_REQUIRED",
          statusCode: 422,
        });
      }
    }
    const request = await prisma.$transaction(async (tx) => {
      const created = await tx.verificationRequest.create({
        data: {
          userId,
          documentType: input.documentType,
          status: input.status,
          reviewedAt: new Date(),
          reviewedBy: actor.userId,
          reviewNotes: input.reviewNotes,
        },
      });
      await tx.user.update({ where: { id: userId }, data: { verificationStatus: input.status } });
      return created;
    });
    await immutableAuditLogService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "USER_VERIFICATION_REVIEWED",
      entity: "VerificationRequest",
      entityId: request.id,
      oldValues: { status: user.verificationStatus },
      newValues: { status: input.status, documentType: input.documentType },
      reason: input.auditReason,
      ...metadata,
    });
    return request;
  },

  async manualOverride(
    actor: { userId: string; role: UserRole },
    userId: string,
    input: {
      documentType: string;
      overrideDays: number;
      overrideReason: string;
      auditReason: string;
    },
    metadata: { ipAddress?: string; userAgent?: string },
  ) {
    if (actor.role !== "SUPER_ADMIN") {
      throw new AppError("Super Admin access required", { code: "FORBIDDEN", statusCode: 403 });
    }
    if (input.overrideDays < 1 || input.overrideDays > 30) {
      throw new AppError("Manual verification override may not exceed 30 days", {
        code: "INVALID_OVERRIDE_DURATION",
        statusCode: 422,
      });
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, verificationStatus: true },
    });
    if (!user) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    const expiresAt = new Date(Date.now() + input.overrideDays * 24 * 60 * 60 * 1000);
    const request = await prisma.$transaction(async (tx) => {
      const created = await tx.verificationRequest.create({
        data: {
          userId,
          documentType: input.documentType,
          status: "VERIFIED",
          reviewedAt: new Date(),
          reviewedBy: actor.userId,
          reviewNotes: input.overrideReason,
          expiresAt,
          manualOverride: true,
          overrideReason: input.overrideReason,
        },
      });
      await tx.user.update({ where: { id: userId }, data: { verificationStatus: "VERIFIED" } });
      return created;
    });
    await immutableAuditLogService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "USER_VERIFICATION_MANUAL_OVERRIDE",
      entity: "VerificationRequest",
      entityId: request.id,
      oldValues: { status: user.verificationStatus },
      newValues: { status: "VERIFIED", expiresAt: expiresAt.toISOString() },
      reason: input.auditReason,
      ...metadata,
    });
    return request;
  },

  async expireReviews(now = new Date()) {
    const expired = await prisma.verificationRequest.findMany({
      where: { manualOverride: true, status: "VERIFIED", expiresAt: { lte: now } },
      select: { id: true, userId: true },
    });
    let updated = 0;
    for (const request of expired) {
      const latest = await prisma.verificationRequest.findFirst({
        where: { userId: request.userId },
        orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
        select: { id: true },
      });
      if (latest?.id !== request.id) continue;
      await prisma.$transaction([
        prisma.verificationRequest.update({
          where: { id: request.id },
          data: { status: "EXPIRED" },
        }),
        prisma.user.updateMany({
          where: { id: request.userId, verificationStatus: "VERIFIED" },
          data: { verificationStatus: "EXPIRED" },
        }),
      ]);
      updated += 1;
    }
    return updated;
  },
};
