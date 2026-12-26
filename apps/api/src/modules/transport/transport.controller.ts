import type { NextFunction, Request, Response } from "express";
import type { AssignTransportRequest, CreateTransportRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { transportService } from "./transport.service";
import { custodyService } from "../payments/custody.service";
function userId(request: Request): string {
  if (!request.user) throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  return request.user.userId;
}
export async function createTransportController(
  request: Request<Record<string, never>, unknown, CreateTransportRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await transportService.createTransport(userId(request), request.body),
      "Transport created",
      201,
    );
  } catch (error) {
    next(error);
  }
}
export async function listTransportController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(response, await transportService.listForUser(userId(request)));
  } catch (error) {
    next(error);
  }
}
export async function getTransportController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await transportService.getForUser(userId(request), request.params.transportId),
    );
  } catch (error) {
    next(error);
  }
}
export async function assignTransportController(
  request: Request<{ transportId: string }, unknown, AssignTransportRequest>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await transportService.assign(
        userId(request),
        request.params.transportId,
        request.body.transporterId,
        request.body.vehicleId,
      ),
    );
  } catch (error) {
    next(error);
  }
}
export async function updateTransportStatusController(
  request: Request<
    { transportId: string },
    unknown,
    {
      status:
        "ACCEPTED" | "PICKUP_STARTED" | "PICKED_UP" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";
    }
  >,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await transportService.updateStatus(
        userId(request),
        request.params.transportId,
        request.body.status,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function issueDispatchPassController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await custodyService.issueDispatchPass(
        userId(request),
        request.params.transportId,
        request.body,
        {
          ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
          userAgent: request.get("user-agent") ?? undefined,
        },
      ),
      "Dispatch pass issued",
      201,
    );
  } catch (error) {
    next(error);
  }
}

export async function confirmEPODController(
  request: Request<{ transportId: string }>,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await custodyService.confirmEPOD(
        userId(request),
        request.params.transportId,
        request.body,
        {
          ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
          userAgent: request.get("user-agent") ?? undefined,
        },
      ),
      "Electronic proof of delivery confirmed",
    );
  } catch (error) {
    next(error);
  }
}
