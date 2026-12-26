import type { UserRole, PublicUserDto } from "./user";

export type BanReasonCode =
  | "POLICY_VIOLATION"
  | "FRAUD_SUSPICIOUS"
  | "REPEATED_DISPUTES"
  | "PLATFORM_MISUSE"
  | "SECURITY_CONCERN"
  | "OTHER";

export interface UserBanRequest {
  reasonCode: BanReasonCode;
  customReason?: string;
}

export interface UserRestoreRequest {
  reason?: string;
}

export interface UserAppealRequest {
  text: string;
}

export type UserAppealDecision = "APPROVE" | "REJECT";

export interface UserAppealReviewRequest {
  decision: UserAppealDecision;
}

export interface UserRoleChangeRequest {
  newRole: UserRole;
  reason?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface RevokeSessionsRequest {
  logoutCurrent?: boolean;
  targetUserId?: string;
}

export interface UpdateAdminProfileRequest {
  name?: string;
  email?: string | null;
  phone?: string | null;
}

export interface UserAdminDetailDto extends PublicUserDto {
  statistics?: {
    ordersCount?: number;
    bookingsCount?: number;
    paymentsCount?: number;
    disputesCount?: number;
    totalSpent?: string;
    totalEarned?: string;
  };
  recentActivity?: Array<{
    type: string;
    message: string;
    createdAt: Date | string;
  }>;
}

export interface CommissionFeeType {
  BUYER_PLATFORM_FEE: "BUYER_PLATFORM_FEE";
  FARMER_COMMISSION: "FARMER_COMMISSION";
  MARKETPLACE_COMMISSION: "MARKETPLACE_COMMISSION";
  TRANSPORT_PLATFORM_FEE: "TRANSPORT_PLATFORM_FEE";
  STORAGE_SERVICE_FEE: "STORAGE_SERVICE_FEE";
  DEFAULT_TRANSACTION_FEE: "DEFAULT_TRANSACTION_FEE";
}

export type CommissionKey = keyof CommissionFeeType;

export interface CommissionDto {
  id?: string;
  name: CommissionKey | string;
  type: CommissionType;
  percentage?: number | null;
  fixedAmount?: number | null;
  isActive: boolean;
  updatedAt?: Date | string;
}

export type CommissionType = "PERCENTAGE" | "FIXED" | "HYBRID";

export interface CommissionUpdateRequest {
  name: CommissionKey | string;
  type: CommissionType;
  percentage?: number | null;
  fixedAmount?: number | null;
  isActive: boolean;
}
