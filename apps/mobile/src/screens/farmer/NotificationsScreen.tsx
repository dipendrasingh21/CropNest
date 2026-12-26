import React, { useEffect } from "react";
import { View, StyleSheet, Pressable, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  useNotificationsQuery,
  useMarkAllNotificationsAsReadMutation,
  useMarkNotificationAsReadMutation,
} from "../../hooks/notifications";
import {
  ScreenContainer,
  SectionHeader,
  Card,
  EmptyState,
  colors,
  typography,
} from "./FarmerDesignSystem";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import type { NotificationSummaryDto } from "@scs/shared-types";

type Props = NativeStackScreenProps<FarmerStackParamList, "Notifications">;

export function NotificationsScreen({ navigation }: Props): React.ReactElement {
  const { data, isLoading, error, refetch } = useNotificationsQuery({ limit: 50 });
  const markAllAsReadMutation = useMarkAllNotificationsAsReadMutation();

  useEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        (data?.notifications.length ?? 0) > 0 ? (
          <Pressable
            onPress={() => markAllAsReadMutation.mutate()}
            disabled={markAllAsReadMutation.isPending}
            style={{ marginRight: 16 }}
          >
            <Text
              style={[
                typography.body,
                {
                  fontWeight: "700",
                  color: colors.primary,
                  opacity: markAllAsReadMutation.isPending ? 0.5 : 1,
                },
              ]}
            >
              Mark All Read
            </Text>
          </Pressable>
        ) : null,
    });
  }, [data?.notifications.length, markAllAsReadMutation, navigation]);

  if (isLoading) {
    return (
      <ScreenContainer>
        <SectionHeader
          title="Notifications"
          subtitle="Stay updated on your bookings, offers, and orders"
        />
        <View style={{ marginTop: 48, alignItems: "center" }} />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="⚠️"
          title="Unable to load notifications"
          message="There was an issue loading your notifications. Please try again."
          action={() => refetch()}
          actionLabel="Retry"
        />
      </ScreenContainer>
    );
  }

  const notifications = data?.notifications ?? [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <ScreenContainer>
      <SectionHeader
        title="Notifications"
        subtitle={
          unreadCount > 0
            ? `${unreadCount} unread message${unreadCount !== 1 ? "s" : ""}`
            : "All caught up! ✨"
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          message="Check back soon for updates on your bookings, offers, and orders."
        />
      ) : (
        <View style={styles.notificationsList}>
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onPress={() => refetch()}
            />
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

interface NotificationItemProps {
  notification: NotificationSummaryDto;
  onPress: () => void;
}

function NotificationItem({ notification, onPress }: NotificationItemProps): React.ReactElement {
  const markAsReadMutation = useMarkNotificationAsReadMutation();

  const handleMarkAsRead = async () => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id, {
        onSuccess: onPress,
      });
    }
  };

  const typeIcon = getTypeIcon(notification.type);
  const typeColor = getTypeColor(notification.type);

  return (
    <Pressable onPress={handleMarkAsRead}>
      <Card>
        <View style={styles.cardContent}>
          <View style={[styles.typeIconBox, { backgroundColor: `${typeColor}20` }]}>
            <Text style={styles.typeIcon}>{typeIcon}</Text>
          </View>

          <View style={styles.notificationContent}>
            <View style={styles.titleRow}>
              <Text style={[typography.body, { fontWeight: "700", flex: 1 }]}>
                {notification.title}
              </Text>
              <View style={[styles.typeTag, { backgroundColor: typeColor }]}>
                <Text style={[typography.caption, { fontWeight: "700" }]}>
                  {notification.type}
                </Text>
              </View>
            </View>

            <Text
              style={[
                typography.bodySmall,
                { color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
              ]}
              numberOfLines={2}
            >
              {notification.message}
            </Text>

            <View style={styles.timestampRow}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {formatTime(notification.createdAt)}
              </Text>
              {!notification.isRead && (
                <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
              )}
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

function getTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    BOOKING: "📅",
    STORAGE: "🏢",
    LOT: "📦",
    MARKETPLACE: "🛍️",
    ORDER: "🎯",
    PAYMENT: "💳",
    TRANSPORT: "🚚",
    DISPUTE: "⚖️",
    SYSTEM: "⚙️",
    IOT: "📡",
  };
  return icons[type] || "🔔";
}

function getTypeColor(type: string): string {
  const colors: Record<string, string> = {
    BOOKING: "#3B82F6",
    STORAGE: "#8B5CF6",
    LOT: "#EF4444",
    MARKETPLACE: "#10B981",
    ORDER: "#F59E0B",
    PAYMENT: "#06B6D4",
    TRANSPORT: "#EC4899",
    DISPUTE: "#EF4444",
    SYSTEM: "#6B7280",
    IOT: "#7C3AED",
  };
  return colors[type] || "#6B7280";
}

function formatTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(date).toLocaleDateString();
}

const styles = StyleSheet.create({
  notificationsList: {
    marginTop: 16,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  typeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  typeIcon: {
    fontSize: 24,
  },
  notificationContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  typeTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timestampRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
