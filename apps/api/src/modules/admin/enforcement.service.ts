import type { UserRole } from "@scs/shared-types";
import { EnforcementTier, Prisma, UserStatus } from "@prisma/client";
import { AppError } from "../../common/errors/app-error";
import { hashBlacklistedIdentity } from "../../common/utils/blacklist";
import { prisma } from "../../lib/prisma";
import { immutableAuditLogService } from "../audit-logs/immutable-audit-log.service";
import { refreshSessionRepository } from "../auth/refresh-session.repository";
import { notificationService } from "../notifications/notification.service";

const activeTripStatuses = ["ACCEPTED", "PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT"] as const;
const blacklistTypes = ["PHONE", "PAN", "GST", "VEHICLE_RC"] as const;

type EnforcementInput = {
  tier: Exclude<EnforcementTier, "NONE">;
  reason: string;
  expiresAt?: Date;
  blacklistIdentities?: Array<{ type: (typeof blacklistTypes)[number]; value: string }>;
  auditReason: string;
};

function assertSuperAdmin(actor: { role: UserRole }) {
  if (actor.role !== "SUPER_ADMIN") {
    throw new AppError("Super Admin access required", { code: "FORBIDDEN", statusCode: 403 });
  }
}

function actionDetails(value: Prisma.JsonValue | null): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export const enforcementService = {
  async apply(
    actor: { userId: string; role: UserRole },
    userId: string,
    input: EnforcementInput,
    metadata: { ipAddress?: string; userAgent?: string },
  ) {
    const now = new Date();
    if (input.expiresAt && input.expiresAt <= now) {
      throw new AppError("Enforcement expiry must be in the future", {
        code: "INVALID_ENFORCEMENT_EXPIRY",
        statusCode: 400,
      });
    }
    if (input.tier === "PERMANENT_BAN") {
      assertSuperAdmin(actor);
      if (input.expiresAt) {
        throw new AppError("Permanent bans cannot have an expiry", {
          code: "INVALID_ENFORCEMENT_EXPIRY",
          statusCode: 400,
        });
      }
    }
    if (input.tier === "TEMPORARY_SUSPENSION" && !input.expiresAt) {
      throw new AppError("Temporary suspension requires an expiry", {
        code: "ENFORCEMENT_EXPIRY_REQUIRED",
        statusCode: 400,
      });
    }
    if (input.tier === "FEATURE_RESTRICTION" && input.expiresAt) {
      throw new AppError("Feature restrictions remain until corrective reactivation", {
        code: "INVALID_ENFORCEMENT_EXPIRY",
        statusCode: 400,
      });
    }
    if (input.tier !== "PERMANENT_BAN" && input.blacklistIdentities?.length) {
      throw new AppError("Identity blacklisting is only allowed with a permanent ban", {
        code: "BLACKLIST_REQUIRES_PERMANENT_BAN",
        statusCode: 400,
      });
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, phone: true, status: true, role: true },
    });
    if (!target) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (target.role === "SUPER_ADMIN") {
      throw new AppError("Super Admin accounts cannot be restricted through enforcement", {
        code: "FORBIDDEN_TARGET",
        statusCode: 403,
      });
    }

    const tier = input.tier as EnforcementTier;
    if (tier !== "SOFT_WARNING") {
      const activeAction = await prisma.enforcementAction.findFirst({
        where: {
          userId,
          isActive: true,
          tier: { not: "SOFT_WARNING" },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: { id: true },
      });
      if (activeAction) {
        throw new AppError("Resolve the current enforcement action before applying another", {
          code: "ACTIVE_ENFORCEMENT_EXISTS",
          statusCode: 409,
        });
      }
    }

    const identities = tier === "PERMANENT_BAN" ? [...(input.blacklistIdentities ?? [])] : [];
    if (
      tier === "PERMANENT_BAN" &&
      target.phone &&
      !identities.some(({ type }) => type === "PHONE")
    ) {
      identities.push({ type: "PHONE", value: target.phone });
    }
    const blacklistedIdentityHashes = identities.map(({ type, value }) => ({
      type,
      hash: hashBlacklistedIdentity(type, value),
    }));
    const result = await prisma.$transaction(async (tx) => {
      const pausedListings =
        tier === "TEMPORARY_SUSPENSION" || tier === "PERMANENT_BAN"
          ? await tx.lotListing.findMany({
              where: { farmerId: userId, status: "ACTIVE" },
              select: { id: true },
            })
          : [];
      const disabledVehicles =
        tier === "TEMPORARY_SUSPENSION" || tier === "PERMANENT_BAN"
          ? await tx.transportVehicle.findMany({
              where: { transporter: { userId }, isActive: true },
              select: { id: true },
            })
          : [];
      const handoffTrips =
        tier === "TEMPORARY_SUSPENSION" || tier === "PERMANENT_BAN"
          ? await tx.transportBooking.findMany({
              where: { transporter: { userId }, status: { in: [...activeTripStatuses] } },
              select: { id: true },
            })
          : [];
      const handoffBookings =
        tier === "TEMPORARY_SUSPENSION" || tier === "PERMANENT_BAN"
          ? await tx.storageBooking.findMany({
              where: {
                facility: { owner: { userId } },
                status: { in: ["CONFIRMED", "ACTIVE"] },
              },
              select: { id: true },
            })
          : [];

      if (pausedListings.length) {
        await tx.lotListing.updateMany({
          where: { id: { in: pausedListings.map(({ id }) => id) }, status: "ACTIVE" },
          data: { status: "PAUSED" },
        });
      }
      if (disabledVehicles.length) {
        await tx.transportVehicle.updateMany({
          where: { id: { in: disabledVehicles.map(({ id }) => id) }, isActive: true },
          data: { isActive: false },
        });
      }

      const userStatus: UserStatus | undefined =
        tier === "FEATURE_RESTRICTION"
          ? "FEATURE_RESTRICTED"
          : tier === "TEMPORARY_SUSPENSION"
            ? "SUSPENDED"
            : tier === "PERMANENT_BAN"
              ? "PERMANENTLY_BANNED"
              : undefined;
      if (userStatus) {
        await tx.user.update({
          where: { id: userId },
          data: {
            status: userStatus,
            suspensionEndDate: tier === "TEMPORARY_SUSPENSION" ? input.expiresAt : null,
            suspensionReason: input.reason,
          },
        });
      }

      const action = await tx.enforcementAction.create({
        data: {
          userId,
          tier,
          reason: input.reason,
          appliedBy: actor.userId,
          expiresAt: input.expiresAt,
          actionDetails: {
            pausedListingIds: pausedListings.map(({ id }) => id),
            disabledVehicleIds: disabledVehicles.map(({ id }) => id),
            handoffTripIds: handoffTrips.map(({ id }) => id),
            handoffBookingIds: handoffBookings.map(({ id }) => id),
            handoffRequired: handoffTrips.length > 0 || handoffBookings.length > 0,
            blacklistedIdentityHashes,
          },
        },
      });
      if (handoffTrips.length > 0 || handoffBookings.length > 0) {
        const handoff = await tx.operationsHandoff.create({
          data: {
            enforcementActionId: action.id,
            affectedUserId: userId,
            reason: input.reason,
            activeTripIds: handoffTrips.map(({ id }) => id),
            activeBookingIds: handoffBookings.map(({ id }) => id),
          },
        });
        const managers = await tx.user.findMany({
          where: {
            OR: [
              { role: "OPERATIONS_MANAGER" },
              {
                roleAssignments: {
                  some: {
                    role: "OPERATIONS_MANAGER",
                    isActive: true,
                    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                  },
                },
              },
            ],
            status: "ACTIVE",
          },
          select: { id: true },
        });
        for (const manager of managers) {
          await notificationService.createNotificationInTransaction(
            {
              userId: manager.id,
              type: "SYSTEM",
              title: "Enforcement operations handoff",
              message:
                "An operator was suspended or banned; active trips or storage bookings need review.",
              data: {
                handoffId: handoff.id,
                affectedUserId: userId,
                activeTripIds: handoffTrips.map(({ id }) => id),
                activeBookingIds: handoffBookings.map(({ id }) => id),
              },
            },
            tx,
          );
        }
      }

      if (tier === "PERMANENT_BAN") {
        for (const identity of blacklistedIdentityHashes) {
          await tx.blacklist.upsert({
            where: {
              entityType_entityValue: { entityType: identity.type, entityValue: identity.hash },
            },
            create: {
              entityType: identity.type,
              entityValue: identity.hash,
              reason: input.reason,
              addedBy: actor.userId,
            },
            update: {
              reason: input.reason,
              addedBy: actor.userId,
              isActive: true,
              expiresAt: null,
            },
          });
        }
      }
      return action;
    });

    if (tier === "TEMPORARY_SUSPENSION" || tier === "PERMANENT_BAN") {
      await refreshSessionRepository.revokeAllUserSessions(userId);
    }
    await immutableAuditLogService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: `USER_ENFORCEMENT_${tier}`,
      entity: "User",
      entityId: userId,
      oldValues: { status: target.status },
      newValues: { status: tier, enforcementActionId: result.id },
      reason: input.auditReason,
      ...metadata,
    });
    return result;
  },

  async reactivate(
    actor: { userId: string; role: UserRole },
    userId: string,
    input: { evidenceDocumentIds: string[]; auditReason: string },
    metadata: { ipAddress?: string; userAgent?: string },
  ) {
    assertSuperAdmin(actor);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });
    if (!user) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    const evidence = await prisma.document.findMany({
      where: {
        id: { in: input.evidenceDocumentIds },
        userId,
        verificationStatus: "VERIFIED",
      },
      select: { id: true },
    });
    if (!evidence.length) {
      throw new AppError("At least one corrective document must be verified", {
        code: "VERIFIED_CORRECTIVE_EVIDENCE_REQUIRED",
        statusCode: 422,
      });
    }

    const action = await prisma.enforcementAction.findFirst({
      where: {
        userId,
        isActive: true,
        tier: { in: ["TEMPORARY_SUSPENSION", "PERMANENT_BAN", "FEATURE_RESTRICTION"] },
      },
      orderBy: { appliedAt: "desc" },
    });
    if (!action && user.status !== "SUSPENDED") {
      throw new AppError("No active enforcement action can be reactivated", {
        code: "ACTIVE_ENFORCEMENT_NOT_FOUND",
        statusCode: 409,
      });
    }
    const details = actionDetails(action?.actionDetails ?? null);
    const listingIds = Array.isArray(details.pausedListingIds)
      ? details.pausedListingIds.filter((id): id is string => typeof id === "string")
      : [];
    const vehicleIds = Array.isArray(details.disabledVehicleIds)
      ? details.disabledVehicleIds.filter((id): id is string => typeof id === "string")
      : [];
    const blacklistedIdentities = Array.isArray(details.blacklistedIdentityHashes)
      ? details.blacklistedIdentityHashes.filter(
          (item): item is { type: string; hash: string } =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as { type?: unknown }).type === "string" &&
            typeof (item as { hash?: unknown }).hash === "string",
        )
      : [];
    const monitoredUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    await prisma.$transaction(async (tx) => {
      if (action) {
        await tx.enforcementAction.update({ where: { id: action.id }, data: { isActive: false } });
      }
      await tx.user.update({
        where: { id: userId },
        data: {
          status: "MONITORED",
          monitoringEndsAt: monitoredUntil,
          suspensionEndDate: null,
          suspensionReason: null,
          appealText: null,
        },
      });
      if (listingIds.length) {
        await tx.lotListing.updateMany({
          where: { id: { in: listingIds }, status: "PAUSED" },
          data: { status: "ACTIVE" },
        });
      }
      if (vehicleIds.length) {
        await tx.transportVehicle.updateMany({
          where: { id: { in: vehicleIds }, isActive: false },
          data: { isActive: true },
        });
      }
      for (const identity of blacklistedIdentities) {
        await tx.blacklist.updateMany({
          where: {
            entityType: identity.type,
            entityValue: identity.hash,
            isActive: true,
          },
          data: { isActive: false },
        });
      }
    });
    await refreshSessionRepository.revokeAllUserSessions(userId);
    await immutableAuditLogService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "USER_ENFORCEMENT_REACTIVATED",
      entity: "User",
      entityId: userId,
      oldValues: { status: user.status, enforcementActionId: action?.id ?? null },
      newValues: {
        status: "MONITORED",
        monitoringEndsAt: monitoredUntil.toISOString(),
        evidenceDocumentIds: evidence.map(({ id }) => id),
      },
      reason: input.auditReason,
      ...metadata,
    });
    return {
      status: "MONITORED",
      monitoringEndsAt: monitoredUntil,
      enforcementActionId: action?.id ?? null,
    };
  },

  async expireScheduled(now = new Date()) {
    const expiredActions = await prisma.enforcementAction.findMany({
      where: {
        isActive: true,
        tier: "TEMPORARY_SUSPENSION",
        expiresAt: { lte: now },
      },
      select: { id: true, userId: true, actionDetails: true },
    });
    for (const action of expiredActions) {
      const details = actionDetails(action.actionDetails);
      const listingIds = Array.isArray(details.pausedListingIds)
        ? details.pausedListingIds.filter((id): id is string => typeof id === "string")
        : [];
      const vehicleIds = Array.isArray(details.disabledVehicleIds)
        ? details.disabledVehicleIds.filter((id): id is string => typeof id === "string")
        : [];
      const activePermanentBan = await prisma.enforcementAction.findFirst({
        where: {
          userId: action.userId,
          isActive: true,
          tier: "PERMANENT_BAN",
          id: { not: action.id },
        },
        select: { id: true },
      });
      await prisma.$transaction(async (tx) => {
        if (!activePermanentBan && listingIds.length) {
          await tx.lotListing.updateMany({
            where: { id: { in: listingIds }, status: "PAUSED" },
            data: { status: "ACTIVE" },
          });
        }
        if (!activePermanentBan && vehicleIds.length) {
          await tx.transportVehicle.updateMany({
            where: { id: { in: vehicleIds }, isActive: false },
            data: { isActive: true },
          });
        }
        await tx.user.updateMany({
          where: { id: action.userId, status: "SUSPENDED", suspensionEndDate: { lte: now } },
          data: { status: "ACTIVE", suspensionEndDate: null, suspensionReason: null },
        });
        await tx.enforcementAction.update({
          where: { id: action.id },
          data: { isActive: false },
        });
      });
    }
    const monitored = await prisma.user.updateMany({
      where: { status: "MONITORED", monitoringEndsAt: { lte: now } },
      data: { status: "ACTIVE", monitoringEndsAt: null },
    });
    return { expiredSuspensions: expiredActions.length, expiredMonitoring: monitored.count };
  },
};
