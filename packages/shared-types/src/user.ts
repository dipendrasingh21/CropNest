export type UserRole =
  | "FARMER"
  | "BUYER"
  | "STORAGE_OWNER"
  | "TRANSPORTER"
  | "FPO"
  | "ADMIN"
  | "SUPER_ADMIN"
  | "OPERATIONS_MANAGER"
  | "LOGISTICS_LEAD"
  | "FINANCE_ANALYST"
  | "VERIFICATION_OFFICER"
  | "COLD_CHAIN_MONITOR"
  | "SUPPORT_ADMIN";

export type UserStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "PENDING"
  | "PERMANENTLY_BANNED"
  | "MONITORED"
  | "FEATURE_RESTRICTED";

export type VerificationStatus =
  | "PENDING"
  | "IN_REVIEW"
  | "NEEDS_RESUBMISSION"
  | "VERIFIED"
  | "REJECTED"
  | "EXPIRED";

export interface PublicUserDto {
  id: string;
  phone: string | null;
  email: string | null;
  username: string | null;
  loginId: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  suspensionEndDate?: Date | null;
  suspensionReason?: string | null;
  appealText?: string | null;
  verificationStatus: VerificationStatus;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}

export interface UserListResponse {
  items: PublicUserDto[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface UserQueryParams {
  page?: number;
  pageSize?: number;
  role?: UserRole;
  status?: UserStatus;
  verificationStatus?: VerificationStatus;
  search?: string;
  pendingAppeal?: boolean;
}
