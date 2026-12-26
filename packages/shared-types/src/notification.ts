export type NotificationType =
  | "BOOKING"
  | "STORAGE"
  | "LOT"
  | "MARKETPLACE"
  | "ORDER"
  | "PAYMENT"
  | "TRANSPORT"
  | "IOT"
  | "DISPUTE"
  | "SYSTEM";

export interface NotificationSummaryDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any> | null;
  isRead: boolean;
  createdAt: Date;
}

export interface NotificationDetailDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any> | null;
  isRead: boolean;
  createdAt: Date;
}

export interface NotificationListResponse {
  notifications: NotificationSummaryDto[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface CreateNotificationRequest {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
}

export interface MarkNotificationReadRequest {
  notificationId: string;
}

export interface NotificationQueryParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: NotificationType;
}
