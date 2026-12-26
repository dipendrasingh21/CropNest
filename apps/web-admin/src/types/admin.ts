import type { PublicUserDto } from "@scs/shared-types";

export type AdminRoute =
  | "/admin/dashboard"
  | "/admin/users"
  | "/admin/facilities"
  | "/admin/disputes"
  | "/admin/orders"
  | "/admin/payments"
  | "/admin/transport"
  | "/admin/iot"
  | "/admin/market-prices"
  | "/admin/notifications"
  | "/admin/analytics"
  | "/admin/settings";

export interface SessionState {
  user: PublicUserDto;
  accessToken: string;
  refreshToken: string;
}
