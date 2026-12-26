import type { NextFunction, Request, Response } from "express";
import type {
  UserBanRequest,
  UserAppealRequest,
  UserAppealReviewRequest,
  UserRoleChangeRequest,
} from "@scs/shared-types";
import { sendSuccess } from "../../common/response";
import { adminUsersService } from "./admin-users.service";
import { enforcementService } from "./enforcement.service";
import type { UserRole } from "@scs/shared-types";
import type { UserQueryParams } from "@scs/shared-types";

type ActorReq = Request & { user?: { userId: string; role: string } };

function getActor(req: ActorReq) {
  return { userId: req.user!.userId, role: req.user!.role };
}
function getMeta(req: ActorReq) {
  const ip =
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    req.ip;
  const userAgent = req.headers["user-agent"];
  return { ip, userAgent };
}

export async function listAdminUsersController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(res, await adminUsersService.listUsers(req.query as unknown as UserQueryParams));
  } catch (error) {
    next(error);
  }
}

export async function verifySuperAdminPasswordController(req: ActorReq, res: Response, next: NextFunction) {
  try {
    await adminUsersService.verifySuperAdminPassword(req.user!.userId, (req.body as { password: string }).password);
    sendSuccess(res, { verified: true });
  } catch (error) {
    next(error);
  }
}

export async function createAdminUserController(req: ActorReq, res: Response, next: NextFunction) {
  try {
    sendSuccess(
      res,
      await adminUsersService.createAdmin(getActor(req), req.body as {
        name: string;
        email: string;
        password: string;
        role: "ADMIN";
        superAdminPassword: string;
      }, getMeta(req)),
    );
  } catch (error) {
    next(error);
  }
}

export async function getAdminUserDetailController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminUsersService.getUserDetail(getActor(req), req.params.userId!),
    );
  } catch (error) {
    next(error);
  }
}

export async function updateAdminManagedUserController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminUsersService.updateManagedUser(
        getActor(req),
        req.params.userId!,
        req.body as { name?: string; email?: string | null; phone?: string | null },
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function banAdminUserController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminUsersService.banUser(
        getActor(req),
        req.params.userId!,
        req.body as UserBanRequest,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function blockAdminUserController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminUsersService.blockUser(
        req.params.userId!,
        (req.body as { reason: string }).reason,
        getActor(req).userId,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function restoreAdminUserController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    const meta = getMeta(req);
    sendSuccess(
      res,
      await enforcementService.reactivate(
        { ...getActor(req), role: getActor(req).role as UserRole },
        req.params.userId!,
        req.body as { evidenceDocumentIds: string[]; auditReason: string },
        { ipAddress: meta.ip, userAgent: meta.userAgent },
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function submitUserAppealController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminUsersService.submitAppeal(
        req.user!.userId,
        (req.body as UserAppealRequest).text,
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function reviewUserAppealController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = req.body as {
      decision: UserAppealReviewRequest["decision"];
      evidenceDocumentIds?: string[];
      auditReason: string;
    };
    if (body.decision === "APPROVE") {
      const meta = getMeta(req);
      sendSuccess(
        res,
        await enforcementService.reactivate(
          { ...getActor(req), role: getActor(req).role as UserRole },
          req.params.userId!,
          {
            evidenceDocumentIds: body.evidenceDocumentIds ?? [],
            auditReason: body.auditReason,
          },
          { ipAddress: meta.ip, userAgent: meta.userAgent },
        ),
      );
      return;
    }
    sendSuccess(
      res,
      await adminUsersService.reviewAppeal(
        getActor(req),
        req.params.userId!,
        body.decision,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}

export async function changeAdminUserRoleController(
  req: ActorReq,
  res: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      res,
      await adminUsersService.changeUserRole(
        getActor(req),
        req.params.userId!,
        req.body as UserRoleChangeRequest,
        getMeta(req),
      ),
    );
  } catch (error) {
    next(error);
  }
}
