import { DisputeStatus } from "@prisma/client";
import type {
  CreateDisputeRequest,
  DisputeDetailDto,
  DisputeListResponse,
  DisputeQueryParams,
  DisputeSummaryDto,
  UpdateDisputeStatusRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { notificationService } from "../notifications/notification.service";
import { disputeRepository } from "./dispute.repository";
import { prisma } from "../../lib/prisma";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function mapDisputeSummary(
  dispute: NonNullable<Awaited<ReturnType<typeof disputeRepository.findDisputeById>>>,
): DisputeSummaryDto {
  return {
    id: dispute.id,
    orderId: dispute.orderId,
    orderNumber: dispute.order?.orderNumber,
    openedById: dispute.openedById,
    claimantName: dispute.openedBy?.name,
    status: dispute.status as DisputeStatus,
    reason: dispute.reason,
    description: dispute.description,
    resolution: dispute.resolution,
    resolvedAt: dispute.resolvedAt,
    createdAt: dispute.createdAt,
    updatedAt: dispute.updatedAt,
  };
}

function mapDisputeDetail(
  dispute: NonNullable<Awaited<ReturnType<typeof disputeRepository.findDisputeById>>>,
  currentUserId?: string,
): DisputeDetailDto {
  const summary = mapDisputeSummary(dispute);
  let counterpartyId: string | undefined;

  if (dispute.order) {
    if (currentUserId === dispute.order.buyerId) {
      counterpartyId = dispute.order.farmerId ?? undefined;
    } else if (currentUserId === dispute.order.farmerId) {
      counterpartyId = dispute.order.buyerId;
    } else {
      counterpartyId =
        dispute.openedById === dispute.order.buyerId
          ? (dispute.order.farmerId ?? undefined)
          : dispute.order.buyerId;
    }
  }

  return {
    ...summary,
    order: dispute.order
      ? {
          id: dispute.order.id,
          orderNumber: dispute.order.orderNumber,
          buyerId: dispute.order.buyerId,
          farmerId: dispute.order.farmerId,
          status: dispute.order.status,
          totalAmount: dispute.order.totalAmount.toString(),
          subtotal: dispute.order.subtotal.toString(),
        }
      : null,
    counterpartyId,
  };
}

const allowedTransitions: Record<DisputeStatus, DisputeStatus[]> = {
  OPEN: [
    DisputeStatus.UNDER_REVIEW,
    DisputeStatus.ESCALATED,
    DisputeStatus.RESOLVED,
    DisputeStatus.REJECTED,
  ],
  UNDER_REVIEW: [DisputeStatus.ESCALATED, DisputeStatus.RESOLVED, DisputeStatus.REJECTED],
  ESCALATED: [DisputeStatus.UNDER_REVIEW, DisputeStatus.RESOLVED, DisputeStatus.REJECTED],
  RESOLVED: [],
  REJECTED: [],
};

function assertTransition(current: DisputeStatus, next: DisputeStatus): void {
  const allowed = allowedTransitions[current] ?? [];
  if (!allowed.includes(next)) {
    throw new AppError(`Invalid dispute status transition from ${current} to ${next}`, {
      code: "INVALID_STATUS_TRANSITION",
      statusCode: 409,
    });
  }
}

// In-flight concurrency lock to prevent simultaneous duplicate dispute creations on the same order
const inFlightDisputes = new Map<string, Promise<DisputeDetailDto>>();

export const disputeService = {
  async createDispute(userId: string, input: CreateDisputeRequest): Promise<DisputeDetailDto> {
    const lockKey = `order:${input.orderId}`;
    if (inFlightDisputes.has(lockKey)) {
      throw new AppError("An active dispute already exists for this order", {
        code: "DISPUTE_ALREADY_EXISTS",
        statusCode: 409,
      });
    }

    const promise = (async () => {
      // 1. Validate order exists and fetch parties
      const order = await disputeRepository.findOrderForDispute(input.orderId);
      if (!order) {
        throw notFound("Order");
      }

      // 2. Strict authorization: user must be buyer or farmer of this order
      const isBuyer = order.buyerId === userId;
      const isFarmer = order.farmerId === userId;
      if (!isBuyer && !isFarmer) {
        throw new AppError("You are not authorized to raise a dispute for this order", {
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }

      // 3. Duplicate protection: cannot have another active dispute on this order
      const activeDispute = await disputeRepository.findActiveDisputeByOrderId(input.orderId);
      if (activeDispute) {
        throw new AppError("An active dispute already exists for this order", {
          code: "DISPUTE_ALREADY_EXISTS",
          statusCode: 409,
        });
      }

      // 4. Derive counterparty from database records (never trust client input)
      const counterpartyId = isBuyer ? order.farmerId : order.buyerId;

      // 5. Persist dispute record
      const dispute = await disputeRepository.createDispute({
        order: { connect: { id: order.id } },
        openedBy: { connect: { id: userId } },
        status: DisputeStatus.OPEN,
        reason: input.reason,
        description: input.description,
      });

      if (isBuyer) {
        const epod = await prisma.electronicPOD.findUnique({
          where: { orderId: order.id },
          select: { confirmedAt: true, status: true, id: true },
        });
        if (
          epod?.confirmedAt &&
          Date.now() - epod.confirmedAt.getTime() <= 24 * 60 * 60 * 1000 &&
          epod.status !== "REJECTED"
        ) {
          await prisma.$transaction([
            prisma.escrowAccount.updateMany({
              where: { orderId: order.id, status: { notIn: ["RELEASED", "FROZEN"] } },
              data: {
                status: "DISPUTED",
                disputedAt: new Date(),
                disputeReason: `Buyer quality/weight dispute: ${input.reason}`,
              },
            }),
            prisma.electronicPOD.update({
              where: { id: epod.id },
              data: {
                status: "DISPUTED",
                disputeRaised: true,
                disputeRaisedAt: new Date(),
                disputeReason: input.description,
              },
            }),
          ]);
        }
      }

      // 6. Send in-app notification to counterparty
      if (counterpartyId) {
        try {
          await notificationService.createNotification({
            userId: counterpartyId,
            type: "DISPUTE",
            title: "Dispute Raised on Order",
            message: `A dispute has been raised on order ${order.orderNumber} for reason: ${input.reason}`,
            data: {
              disputeId: dispute.id,
              orderId: order.id,
              orderNumber: order.orderNumber,
              openedById: userId,
              reason: input.reason,
            },
          });
        } catch (error) {
          // Failure in non-blocking notification must not fail dispute creation
          console.error("Failed to send dispute notification to counterparty:", error);
        }
      }

      return mapDisputeDetail(dispute, userId);
    })();

    inFlightDisputes.set(lockKey, promise);
    try {
      return await promise;
    } finally {
      inFlightDisputes.delete(lockKey);
    }
  },

  async getDispute(userId: string, userRole: string, disputeId: string): Promise<DisputeDetailDto> {
    const dispute = await disputeRepository.findDisputeById(disputeId);
    if (!dispute) {
      throw notFound("Dispute");
    }

    // IDOR protection: only claimant, order buyer, order farmer, or ADMIN can view
    if (userRole !== "ADMIN" && userRole !== "SUPER_ADMIN" && userRole !== "OPERATIONS_MANAGER") {
      const isClaimant = dispute.openedById === userId;
      const isBuyer = dispute.order?.buyerId === userId;
      const isFarmer = dispute.order?.farmerId === userId;

      if (!isClaimant && !isBuyer && !isFarmer) {
        // Return 404 to avoid leaking existence of other tenants' disputes
        throw notFound("Dispute");
      }
    }

    return mapDisputeDetail(dispute, userId);
  },

  async listDisputes(
    userId: string,
    userRole: string,
    params: DisputeQueryParams,
  ): Promise<DisputeListResponse> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));

    let items: Awaited<ReturnType<typeof disputeRepository.findDisputeById>>[];
    let total: number;

    if (userRole === "ADMIN" || userRole === "SUPER_ADMIN" || userRole === "OPERATIONS_MANAGER") {
      [items, total] = await disputeRepository.listAllDisputes({
        page,
        pageSize,
        status: params.status,
        orderId: params.orderId,
      });
    } else {
      [items, total] = await disputeRepository.listUserDisputes(userId, {
        page,
        pageSize,
        status: params.status,
        orderId: params.orderId,
      });
    }

    return {
      items: items.map((d) => mapDisputeSummary(d!)),
      total,
      page,
      pageSize,
    };
  },

  async updateDisputeStatus(
    adminUserId: string,
    disputeId: string,
    input: UpdateDisputeStatusRequest,
  ): Promise<DisputeDetailDto> {
    const dispute = await disputeRepository.findDisputeById(disputeId);
    if (!dispute) {
      throw notFound("Dispute");
    }

    // Assert status transition
    assertTransition(dispute.status, input.status);

    const isTerminal =
      input.status === DisputeStatus.RESOLVED || input.status === DisputeStatus.REJECTED;

    if (isTerminal && (!input.resolution || input.resolution.trim().length < 5)) {
      throw new AppError(
        "Resolution notes of at least 5 characters are required when resolving or rejecting a dispute",
        { code: "RESOLUTION_REQUIRED", statusCode: 400 },
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const changed = await disputeRepository.updateDispute(
        disputeId,
        {
          status: input.status,
          resolution: input.resolution ?? dispute.resolution,
          resolvedAt: isTerminal ? new Date() : undefined,
        },
        tx,
      );
      if (input.status === DisputeStatus.REJECTED && dispute.orderId) {
        const restored = await tx.escrowAccount.updateMany({
          where: { orderId: dispute.orderId!, status: "DISPUTED" },
          data: { status: "HELD", disputedAt: null, disputeReason: null },
        });
        if (restored.count > 0) {
          await tx.electronicPOD.updateMany({
            where: {
              orderId: dispute.orderId!,
              status: "DISPUTED",
              disputeRaised: true,
            },
            data: {
              status: "CONFIRMED",
              disputeRaised: false,
              disputeRaisedAt: null,
              disputeReason: null,
            },
          });
        }
      }
      return changed;
    });

    // Notify parties about dispute status change
    const recipients = new Set<string>();
    recipients.add(dispute.openedById);
    if (dispute.order) {
      if (dispute.order.buyerId) recipients.add(dispute.order.buyerId);
      if (dispute.order.farmerId) recipients.add(dispute.order.farmerId);
    }

    for (const recipientId of recipients) {
      if (recipientId === adminUserId) continue;
      try {
        await notificationService.createNotification({
          userId: recipientId,
          type: "DISPUTE",
          title: `Dispute ${input.status.replace("_", " ")}`,
          message: `The dispute on order ${dispute.order?.orderNumber ?? ""} has been marked as ${input.status}.`,
          data: {
            disputeId: dispute.id,
            orderId: dispute.orderId,
            status: input.status,
            resolution: input.resolution,
          },
        });
      } catch (error) {
        console.error(
          `Failed to send dispute status update notification to ${recipientId}:`,
          error,
        );
      }
    }

    return mapDisputeDetail(updated, adminUserId);
  },
};
