import { useEffect, useState } from "react";
import type { NotificationListResponse, NotificationSummaryDto } from "@scs/shared-types";
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/api/client";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { useToast } from "@/components/Toast";

const formatDate = (value: Date | string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

function getNotificationIcon(type: string): string {
  const icons: Record<string, string> = {
    ORDER: "📦",
    PAYMENT: "💳",
    TRANSPORT: "🚛",
    DISPUTE: "⚠️",
    ALERT: "🔔",
    SYSTEM: "⚙️",
    USER: "👤",
    FACILITY: "🏢",
  };
  return icons[type.toUpperCase()] || "📬";
}

function getNotificationTypeClass(type: string): string {
  const typeColors: Record<string, string> = {
    ORDER: "status-badge--info",
    PAYMENT: "status-badge--success",
    TRANSPORT: "status-badge--info",
    DISPUTE: "status-badge--danger",
    ALERT: "status-badge--warning",
    SYSTEM: "status-badge--muted",
  };
  return typeColors[type.toUpperCase()] || "status-badge--muted";
}

export function NotificationManagementPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState<NotificationSummaryDto[]>([]);
  const [totalNotifications, setTotalNotifications] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "unread" | "read">("all");
  const [updatingNotificationId, setUpdatingNotificationId] = useState<string | null>(null);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const markRead = async (notificationId: string) => {
    setUpdatingNotificationId(notificationId);
    try {
      await markNotificationRead(notificationId);
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId ? { ...notification, isRead: true } : notification,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
      toast.showSuccess("Notification marked as read");
    } catch (caughtError) {
      toast.showError(
        "Could not mark notification as read",
        caughtError instanceof Error ? caughtError.message : "Please try again.",
      );
    } finally {
      setUpdatingNotificationId(null);
    }
  };

  const markAllRead = async () => {
    setMarkingAllRead(true);
    try {
      await markAllNotificationsRead();
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, isRead: true })),
      );
      setUnreadCount(0);
      toast.showSuccess("All notifications marked as read");
    } catch (caughtError) {
      toast.showError(
        "Could not mark notifications as read",
        caughtError instanceof Error ? caughtError.message : "Please try again.",
      );
    } finally {
      setMarkingAllRead(false);
    }
  };

  const loadNotifications = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [notificationsResponse, unreadResponse] = await Promise.all([
        fetchNotifications<NotificationListResponse>({ page: 1, limit: 50 }),
        fetchUnreadCount<{ unreadCount: number }>(),
      ]);

      setNotifications(notificationsResponse.notifications ?? []);
      setTotalNotifications(
        notificationsResponse.total ?? notificationsResponse.notifications?.length ?? 0,
      );
      setUnreadCount(unreadResponse?.unreadCount ?? 0);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "Notification data could not be loaded.";
      setError(message);
      setNotifications([]);
      setTotalNotifications(0);
      setUnreadCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const filteredNotifications = notifications.filter((notification) => {
    if (categoryFilter === "unread") return !notification.isRead;
    if (categoryFilter === "read") return notification.isRead;
    return true;
  });

  if (isLoading) {
    return (
      <LoadingState
        title="Loading Notifications"
        message="Fetching notification inbox and unread count from the backend API…"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Notification data could not be loaded"
        message={error}
        onRetry={loadNotifications}
      />
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">Notifications Center</h2>
            <p className="page-header-subtitle">
              System alerts, updates, and activity notifications for your account
            </p>
          </div>
          <button
            className="secondary-button"
            onClick={() => loadNotifications()}
            style={{ minWidth: "120px" }}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="tab-bar" style={{ marginBottom: 24 }}>
        <button
          className={`tab-button ${categoryFilter === "all" ? "tab-button--active" : ""}`}
          onClick={() => setCategoryFilter("all")}
        >
          <span>All</span>
          <span className="tab-badge">{notifications.length}</span>
        </button>
        <button
          className={`tab-button ${categoryFilter === "unread" ? "tab-button--active" : ""}`}
          onClick={() => setCategoryFilter("unread")}
        >
          <span>Unread</span>
          <span className="tab-badge">{unreadCount}</span>
        </button>
        <button
          className={`tab-button ${categoryFilter === "read" ? "tab-button--active" : ""}`}
          onClick={() => setCategoryFilter("read")}
        >
          <span>Read</span>
          <span className="tab-badge">{notifications.length - unreadCount}</span>
        </button>
      </div>

      <div aria-label="Notification summary" style={{ display: "flex", gap: 24, marginBottom: 16 }}>
        <div>
          <strong>Unread notifications</strong>
          <span> {unreadCount}</span>
        </div>
        <div>
          <strong>Total notifications</strong>
          <span> {totalNotifications}</span>
        </div>
      </div>

      {filteredNotifications.length === 0 ? (
        <div
          style={{
            padding: "64px 24px",
            textAlign: "center",
            background: "var(--cream)",
            borderRadius: "16px",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div style={{ fontSize: "4rem", marginBottom: "20px" }}>🎉</div>
          <h3
            style={{
              margin: "0 0 12px",
              fontSize: "1.5rem",
              fontWeight: 600,
              color: "var(--text-primary)",
            }}
          >
            You're all caught up!
          </h3>
          <p
            style={{
              margin: 0,
              fontSize: "1rem",
              color: "var(--text-secondary)",
              maxWidth: "400px",
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            {categoryFilter === "unread"
              ? "No unread notifications. Great job staying on top of things!"
              : categoryFilter === "read"
                ? "No read notifications in your inbox yet."
                : "There are no notifications in your inbox for this account."}
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {filteredNotifications.map((notification) => (
            <div
              key={notification.id}
              className="notification-card"
              style={{
                border: `2px solid ${notification.isRead ? "var(--border-subtle)" : "var(--primary)"}`,
                borderRadius: "16px",
                padding: "20px",
                background: notification.isRead ? "var(--surface)" : "var(--cream)",
                transition: "all 0.2s ease",
                position: "relative",
              }}
            >
              {!notification.isRead && (
                <div
                  style={{
                    position: "absolute",
                    top: "20px",
                    right: "20px",
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    background: "var(--primary)",
                    boxShadow: "0 0 0 3px var(--primary-soft)",
                  }}
                />
              )}

              <div
                style={{
                  display: "flex",
                  gap: "16px",
                  alignItems: "flex-start",
                }}
              >
                <div
                  style={{
                    fontSize: "2rem",
                    lineHeight: 1,
                    flexShrink: 0,
                  }}
                >
                  {getNotificationIcon(notification.type)}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      flexWrap: "wrap",
                      marginBottom: "8px",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <h4
                        style={{
                          margin: "0 0 4px",
                          fontSize: "1.05rem",
                          fontWeight: 600,
                          color: "var(--text-primary)",
                        }}
                      >
                        {notification.title}
                      </h4>
                      <span
                        className={`status-badge ${getNotificationTypeClass(notification.type)}`}
                        style={{ fontSize: "0.7rem", padding: "2px 8px" }}
                      >
                        {notification.type}
                      </span>
                    </div>
                  </div>

                  <p
                    style={{
                      margin: "12px 0 0",
                      fontSize: "0.95rem",
                      color: "var(--text-secondary)",
                      lineHeight: "1.6",
                    }}
                  >
                    {notification.message}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "12px",
                      paddingTop: "12px",
                      borderTop: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "var(--muted)",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <span>🕐</span>
                      {formatDate(notification.createdAt)}
                    </div>

                    {!notification.isRead && (
                      <button
                        className="ghost-button"
                        style={{ padding: "4px 12px", fontSize: "0.8rem" }}
                        onClick={() => void markRead(notification.id)}
                        disabled={updatingNotificationId === notification.id || markingAllRead}
                      >
                        {updatingNotificationId === notification.id ? "Marking…" : "Mark as read"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredNotifications.length > 0 && (
        <div
          style={{
            marginTop: "24px",
            padding: "16px",
            textAlign: "center",
            background: "var(--cream)",
            borderRadius: "12px",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <button
            className="secondary-button"
            onClick={() => void markAllRead()}
            disabled={markingAllRead || unreadCount === 0}
            style={{ minWidth: "180px" }}
          >
            {markingAllRead ? "Marking…" : "✓ Mark All as Read"}
          </button>
        </div>
      )}
    </div>
  );
}
