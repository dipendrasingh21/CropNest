import type {
  NotificationDetailDto,
  NotificationListResponse,
  NotificationQueryParams,
  UnreadCountResponse,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("Notification request was not successful");
  return response.data.data;
}

/**
 * List notifications with pagination and filters
 */
export function listNotifications(
  params?: NotificationQueryParams,
): Promise<NotificationListResponse> {
  return unwrap(apiClient.get<ApiResponse<NotificationListResponse>>("/notifications", { params }));
}

/**
 * Get a single notification by ID
 */
export function getNotification(notificationId: string): Promise<NotificationDetailDto> {
  return unwrap(
    apiClient.get<ApiResponse<NotificationDetailDto>>(`/notifications/${notificationId}`),
  );
}

/**
 * Get unread notification count
 */
export function getUnreadCount(): Promise<UnreadCountResponse> {
  return unwrap(apiClient.get<ApiResponse<UnreadCountResponse>>("/notifications/unread/count"));
}

/**
 * Mark a notification as read
 */
export function markNotificationAsRead(notificationId: string): Promise<NotificationDetailDto> {
  return unwrap(
    apiClient.patch<ApiResponse<NotificationDetailDto>>(`/notifications/${notificationId}/read`),
  );
}

/**
 * Mark all notifications as read
 */
export function markAllNotificationsAsRead(): Promise<{ markedCount: number }> {
  return unwrap(apiClient.patch<ApiResponse<{ markedCount: number }>>("/notifications/read-all"));
}

/**
 * Delete a notification
 */
export function deleteNotification(notificationId: string): Promise<void> {
  return unwrap(apiClient.delete<ApiResponse<void>>(`/notifications/${notificationId}`));
}
