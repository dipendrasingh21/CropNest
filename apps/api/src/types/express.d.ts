import type { UserRole } from "@scs/shared-types";

export interface AuthenticatedUser {
  userId: string;
  role: UserRole;
  scopeKey?: string;
  assignmentValidated?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
