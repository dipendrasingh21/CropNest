import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

export interface FpoOrganization {
  id: string;
  name: string;
  village: string | null;
  district: string | null;
  state: string | null;
}

export interface FpoMembershipRequest {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  fpo: { id: string; name: string };
}

export interface FpoMember {
  id: string;
  userId: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  designation: string | null;
  joinedAt: string;
  user: { id: string; name: string; phone: string | null; email: string | null };
}

export interface FpoPayout {
  id: string;
  amount: string;
  currency: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "PAID";
  reviewNote: string | null;
  paymentReference: string | null;
  member: { id: string; name: string };
  createdAt: string;
}

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("FPO request was not successful");
  return response.data.data;
}

export function getFpoOrganizations(): Promise<FpoOrganization[]> {
  return unwrap(apiClient.get<ApiResponse<FpoOrganization[]>>("/fpo/organizations"));
}

export function requestFpoMembership(fpoId: string): Promise<FpoMembershipRequest> {
  return unwrap(apiClient.post<ApiResponse<FpoMembershipRequest>>("/fpo/memberships", { fpoId }));
}

export function getFpoMembers(): Promise<FpoMember[]> {
  return unwrap(apiClient.get<ApiResponse<FpoMember[]>>("/fpo/members"));
}

export function reviewFpoMembership(
  membershipId: string,
  status: "APPROVED" | "REJECTED",
): Promise<FpoMember> {
  return unwrap(
    apiClient.patch<ApiResponse<FpoMember>>(`/fpo/members/${membershipId}`, { status }),
  );
}

export function getFpoPayouts(): Promise<FpoPayout[]> {
  return unwrap(apiClient.get<ApiResponse<FpoPayout[]>>("/fpo/payouts"));
}

export function requestFpoPayout(input: {
  memberUserId: string;
  amount: number;
  reason: string;
}): Promise<FpoPayout> {
  return unwrap(apiClient.post<ApiResponse<FpoPayout>>("/fpo/payouts", input));
}
