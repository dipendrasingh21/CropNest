export type NotificationChannel = "EMAIL" | "SMS" | "PUSH";

export type NotificationCategory =
  | "NEW_ORDERS"
  | "NEW_BOOKINGS"
  | "PAYMENTS"
  | "DISPUTES"
  | "TRANSPORT"
  | "IOT_ALERTS"
  | "SYSTEM_ALERTS"
  | "SECURITY_ALERTS";

export interface NotificationPreferenceDto {
  userId: string;
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
  configured: boolean;
}

export interface NotificationChannelConfigDto {
  channel: NotificationChannel;
  configured: boolean;
}

export interface NotificationPreferenceUpdateDto {
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
}
