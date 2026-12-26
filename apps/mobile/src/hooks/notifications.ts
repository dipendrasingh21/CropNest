import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NotificationQueryParams } from "@scs/shared-types";
import {
  deleteNotification,
  getNotification,
  getUnreadCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/api/notifications";

export const notificationQueryKeys = {
  all: ["notifications"] as const,
  lists: () => [...notificationQueryKeys.all, "list"] as const,
  list: (params?: NotificationQueryParams) => [...notificationQueryKeys.lists(), params] as const,
  unreadCount: () => [...notificationQueryKeys.all, "unread-count"] as const,
  detail: (notificationId: string) => [...notificationQueryKeys.all, notificationId] as const,
};

/**
 * Query for listing notifications with pagination and filters
 */
export function useNotificationsQuery(params?: NotificationQueryParams) {
  return useQuery({
    queryKey: notificationQueryKeys.list(params),
    queryFn: () => listNotifications(params),
    meta: { requiresAuth: true },
  });
}

/**
 * Query for getting a single notification
 */
export function useNotificationQuery(notificationId: string) {
  return useQuery({
    queryKey: notificationQueryKeys.detail(notificationId),
    queryFn: () => getNotification(notificationId),
    enabled: Boolean(notificationId),
    meta: { requiresAuth: true },
  });
}

/**
 * Query for getting unread notification count
 */
export function useUnreadCountQuery() {
  return useQuery({
    queryKey: notificationQueryKeys.unreadCount(),
    queryFn: getUnreadCount,
    meta: { requiresAuth: true },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
}

/**
 * Mutation for marking a notification as read
 */
export function useMarkNotificationAsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) => markNotificationAsRead(notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount() });
    },
  });
}

/**
 * Mutation for marking all notifications as read
 */
export function useMarkAllNotificationsAsReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount() });
    },
  });
}

/**
 * Mutation for deleting a notification
 */
export function useDeleteNotificationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) => deleteNotification(notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount() });
    },
  });
}
