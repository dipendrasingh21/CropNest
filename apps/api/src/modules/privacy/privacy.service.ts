import { ConsentType, DataRequestType, Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { immutableAuditLogService } from "../audit-logs/immutable-audit-log.service";

const REQUIRED_CONSENT_TYPES: ConsentType[] = ["TERMS_OF_SERVICE", "PRIVACY_POLICY"];

function assertAuditReason(reason: string): void {
  if (reason.trim().length < 10 || reason.trim().length > 1000) {
    throw new AppError("A meaningful audit reason is required", {
      code: "AUDIT_REASON_REQUIRED",
      statusCode: 422,
    });
  }
}

export const privacyService = {
  async listCurrentTerms() {
    return prisma.termsVersion.findMany({
      where: { isActive: true, effectiveFrom: { lte: new Date() } },
      select: { id: true, version: true, type: true, contentUrl: true, effectiveFrom: true },
      orderBy: [{ type: "asc" }, { effectiveFrom: "desc" }],
    });
  },

  async requiredConsents(userId: string) {
    const now = new Date();
    const latestVersions = await prisma.termsVersion.findMany({
      where: {
        isActive: true,
        effectiveFrom: { lte: now },
        type: { in: REQUIRED_CONSENT_TYPES },
      },
      orderBy: { effectiveFrom: "desc" },
      distinct: ["type"],
      select: { id: true, type: true, version: true, contentUrl: true },
    });
    if (latestVersions.length === 0) {
      return [];
    }

    const accepted = await prisma.consentRecord.findMany({
      where: {
        userId,
        termsVersionId: { in: latestVersions.map((version) => version.id) },
        consentType: { in: REQUIRED_CONSENT_TYPES },
        isCurrent: true,
        withdrawnAt: null,
      },
      select: { termsVersionId: true, consentType: true },
    });
    return latestVersions.filter(
      (version) =>
        !accepted.some(
          (record) => record.termsVersionId === version.id && record.consentType === version.type,
        ),
    );
  },

  async acceptConsent(
    userId: string,
    input: {
      termsVersionId: string;
      consentType: ConsentType;
      ipAddress: string;
      deviceMetadata: Prisma.InputJsonValue;
    },
    actorRole: Parameters<typeof immutableAuditLogService.record>[0]["actorRole"],
    userAgent?: string,
  ) {
    const version = await prisma.termsVersion.findFirst({
      where: {
        id: input.termsVersionId,
        type: input.consentType,
        isActive: true,
        effectiveFrom: { lte: new Date() },
      },
    });
    if (!version) {
      throw new AppError("The requested policy version is not current", {
        code: "TERMS_VERSION_NOT_CURRENT",
        statusCode: 409,
      });
    }

    const now = new Date();
    const record = await prisma.$transaction(async (tx) => {
      await tx.consentRecord.updateMany({
        where: { userId, consentType: input.consentType, isCurrent: true },
        data: { isCurrent: false },
      });
      return tx.consentRecord.upsert({
        where: {
          userId_termsVersionId_consentType: {
            userId,
            termsVersionId: version.id,
            consentType: input.consentType,
          },
        },
        create: {
          userId,
          termsVersionId: version.id,
          consentType: input.consentType,
          acceptedAt: now,
          ipAddress: input.ipAddress,
          deviceMetadata: input.deviceMetadata,
          isCurrent: true,
        },
        update: {
          acceptedAt: now,
          ipAddress: input.ipAddress,
          deviceMetadata: input.deviceMetadata,
          isCurrent: true,
          withdrawnAt: null,
        },
      });
    });
    await immutableAuditLogService.record({
      actorId: userId,
      actorRole,
      action: "CONSENT_ACCEPTED",
      entity: "ConsentRecord",
      entityId: record.id,
      newValues: { termsVersionId: version.id, consentType: input.consentType },
      ipAddress: input.ipAddress,
      userAgent,
    });
    return { id: record.id, consentType: record.consentType, acceptedAt: record.acceptedAt };
  },

  async withdrawConsent(
    userId: string,
    consentType: ConsentType,
    actorRole: Parameters<typeof immutableAuditLogService.record>[0]["actorRole"],
    ipAddress: string,
    userAgent?: string,
  ) {
    const now = new Date();
    const result = await prisma.consentRecord.updateMany({
      where: { userId, consentType, isCurrent: true, withdrawnAt: null },
      data: { isCurrent: false, withdrawnAt: now },
    });
    if (result.count === 0) {
      throw new AppError("No current consent record was found", {
        code: "CONSENT_RECORD_NOT_FOUND",
        statusCode: 404,
      });
    }
    await immutableAuditLogService.record({
      actorId: userId,
      actorRole,
      action: "CONSENT_WITHDRAWN",
      entity: "ConsentRecord",
      newValues: { consentType },
      ipAddress,
      userAgent,
    });
    return { withdrawn: true, withdrawnAt: now };
  },

  async getPersonalDataSummary(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        verificationStatus: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        farmerProfile: true,
        buyerProfile: true,
        storageOwner: true,
        transporter: true,
        documents: {
          select: { id: true, type: true, name: true, verificationStatus: true, uploadedAt: true },
        },
      },
    });
    if (!user) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    return user;
  },

  async submitDataRequest(
    userId: string,
    requestType: DataRequestType,
    details: Prisma.InputJsonValue | undefined,
    actorRole: Parameters<typeof immutableAuditLogService.record>[0]["actorRole"],
    ipAddress: string,
    userAgent?: string,
  ) {
    const request = await prisma.dataRequest.create({
      data: { userId, requestType, details },
    });
    await immutableAuditLogService.record({
      actorId: userId,
      actorRole,
      action: "DATA_PRINCIPAL_REQUESTED",
      entity: "DataRequest",
      entityId: request.id,
      newValues: { requestType },
      ipAddress,
      userAgent,
    });
    return request;
  },

  async listDataRequests(userId: string) {
    return prisma.dataRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: "desc" },
      select: {
        id: true,
        requestType: true,
        status: true,
        requestedAt: true,
        processedAt: true,
        processingNotes: true,
      },
    });
  },

  async listAdminDataRequests() {
    return prisma.dataRequest.findMany({
      orderBy: { requestedAt: "asc" },
      select: {
        id: true,
        userId: true,
        requestType: true,
        status: true,
        details: true,
        requestedAt: true,
        processedAt: true,
        processedBy: true,
        processingNotes: true,
      },
    });
  },

  async approveDataRequest(input: {
    requestId: string;
    actorId: string;
    actorRole: Parameters<typeof immutableAuditLogService.record>[0]["actorRole"];
    auditReason: string;
    ipAddress: string;
    userAgent?: string;
  }) {
    assertAuditReason(input.auditReason);
    const request = await prisma.dataRequest.findUnique({ where: { id: input.requestId } });
    if (!request) {
      throw new AppError("Data request not found", {
        code: "DATA_REQUEST_NOT_FOUND",
        statusCode: 404,
      });
    }
    if (request.requestType === "ACCESS") {
      throw new AppError("Access requests are fulfilled directly by the data summary endpoint", {
        code: "DATA_REQUEST_NOT_APPROVABLE",
        statusCode: 409,
      });
    }
    if (!["PENDING", "IN_REVIEW"].includes(request.status)) {
      throw new AppError("Only pending data requests can be approved", {
        code: "DATA_REQUEST_STATE_INVALID",
        statusCode: 409,
      });
    }
    const approved = await prisma.dataRequest.update({
      where: { id: request.id },
      data: {
        status: "APPROVED",
        processedBy: input.actorId,
        processingNotes: "Approved for execution",
      },
    });
    await immutableAuditLogService.record({
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: "DATA_REQUEST_APPROVED",
      entity: "DataRequest",
      entityId: request.id,
      oldValues: { status: request.status },
      newValues: { status: approved.status, requestType: request.requestType },
      reason: input.auditReason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return approved;
  },

  async executeDataRequest(input: {
    requestId: string;
    actorId: string;
    actorRole: Parameters<typeof immutableAuditLogService.record>[0]["actorRole"];
    auditReason: string;
    ipAddress: string;
    userAgent?: string;
  }) {
    assertAuditReason(input.auditReason);
    const request = await prisma.dataRequest.findUnique({ where: { id: input.requestId } });
    if (!request) {
      throw new AppError("Data request not found", {
        code: "DATA_REQUEST_NOT_FOUND",
        statusCode: 404,
      });
    }
    if (request.status !== "APPROVED" || !["CORRECTION", "ERASURE"].includes(request.requestType)) {
      throw new AppError("An approved correction or erasure request is required", {
        code: "DATA_REQUEST_NOT_APPROVED",
        statusCode: 409,
      });
    }

    const allowedFields = ["name", "email", "phone", "avatarUrl"] as const;
    const correction: Prisma.UserUpdateInput = {};
    let changedFields: string[] = [];
    if (request.requestType === "CORRECTION") {
      const details =
        request.details && typeof request.details === "object" && !Array.isArray(request.details)
          ? (request.details as Record<string, unknown>)
          : {};
      const entries = Object.entries(details);
      if (
        entries.length === 0 ||
        entries.some(([key]) => !allowedFields.includes(key as (typeof allowedFields)[number]))
      ) {
        throw new AppError("Correction requests may only change name, email, phone, or avatarUrl", {
          code: "DATA_CORRECTION_FIELDS_INVALID",
          statusCode: 422,
        });
      }
      for (const [key, value] of entries) {
        if (key === "name") {
          if (typeof value !== "string" || value.trim().length < 1 || value.trim().length > 255) {
            throw new AppError("Corrected name is invalid", {
              code: "DATA_CORRECTION_INVALID",
              statusCode: 422,
            });
          }
          correction.name = value.trim();
        } else if (key === "email") {
          if (
            value !== null &&
            (typeof value !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
          ) {
            throw new AppError("Corrected email is invalid", {
              code: "DATA_CORRECTION_INVALID",
              statusCode: 422,
            });
          }
          correction.email = value as string | null;
        } else if (key === "phone") {
          if (value !== null && (typeof value !== "string" || !/^\+?\d{10,15}$/.test(value))) {
            throw new AppError("Corrected phone is invalid", {
              code: "DATA_CORRECTION_INVALID",
              statusCode: 422,
            });
          }
          correction.phone = value as string | null;
        } else {
          if (value !== null && (typeof value !== "string" || !/^https:\/\//.test(value))) {
            throw new AppError("Corrected avatar URL must use HTTPS", {
              code: "DATA_CORRECTION_INVALID",
              statusCode: 422,
            });
          }
          correction.avatarUrl = value as string | null;
        }
      }
      changedFields = entries.map(([key]) => key);
    }

    await prisma.$transaction(async (tx) => {
      if (request.requestType === "CORRECTION") {
        await tx.user.update({ where: { id: request.userId }, data: correction });
      } else {
        await tx.user.update({
          where: { id: request.userId },
          data: {
            name: `Deleted User ${request.userId}`,
            email: null,
            phone: null,
            passwordHash: null,
            avatarUrl: null,
            status: "INACTIVE",
          },
        });
        await Promise.all([
          tx.farmerProfile.updateMany({
            where: { userId: request.userId },
            data: {
              farmerCode: null,
              village: null,
              district: null,
              state: null,
              pincode: null,
              totalLandArea: null,
              landUnit: null,
              preferredLanguage: null,
            },
          }),
          tx.buyerProfile.updateMany({
            where: { userId: request.userId },
            data: {
              buyerCode: null,
              address: null,
              village: null,
              district: null,
              state: null,
              pincode: null,
            },
          }),
          tx.storageOwner.updateMany({
            where: { userId: request.userId },
            data: { ownerCode: null },
          }),
          tx.transporter.updateMany({
            where: { userId: request.userId },
            data: { transporterCode: null },
          }),
        ]);
        changedFields = [
          ...allowedFields,
          "passwordHash",
          "status",
          "farmerProfile",
          "buyerProfile",
          "storageOwner",
          "transporter",
        ];
      }
      await tx.dataRequest.update({
        where: { id: request.id },
        data: {
          status: "FULFILLED",
          processedAt: new Date(),
          processedBy: input.actorId,
          processingNotes: `Approved ${request.requestType.toLowerCase()} executed; statutory, financial, tax, and audit records retained`,
        },
      });
    });
    await immutableAuditLogService.record({
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: `DATA_REQUEST_${request.requestType}_EXECUTED`,
      entity: "DataRequest",
      entityId: request.id,
      oldValues: { status: request.status },
      newValues: { status: "FULFILLED", changedFields },
      reason: input.auditReason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { id: request.id, status: "FULFILLED", changedFields };
  },

  async createTermsVersion(input: {
    version: string;
    type: ConsentType;
    contentUrl: string;
    actorId: string;
    actorRole: Parameters<typeof immutableAuditLogService.record>[0]["actorRole"];
    auditReason: string;
    ipAddress: string;
    userAgent?: string;
  }) {
    const version = await prisma.$transaction(async (tx) => {
      await tx.termsVersion.updateMany({
        where: { type: input.type, isActive: true },
        data: { isActive: false },
      });
      return tx.termsVersion.create({
        data: {
          version: input.version,
          type: input.type,
          contentUrl: input.contentUrl,
          effectiveFrom: new Date(),
          isActive: true,
        },
      });
    });
    await immutableAuditLogService.record({
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: "TERMS_VERSION_ACTIVATED",
      entity: "TermsVersion",
      entityId: version.id,
      newValues: { version: version.version, type: version.type, contentUrl: version.contentUrl },
      reason: input.auditReason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return version;
  },
};
