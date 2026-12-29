import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { AppButton } from "@/components/shared/AppButton";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { useNotifications } from "@/contexts/NotificationContext";
import { NotificationRow } from "./components/NotificationRow";
import { cn } from "@/lib/utils";

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const [activeTab, setActiveTab] = useState("ALL");

  const filteredNotifications = useMemo(() => {
    if (activeTab === "UNREAD") {
      return notifications.filter((item) => !item.isRead);
    }
    return notifications;
  }, [notifications, activeTab]);

  const hasAnyNotifications = notifications.length > 0;
  const isUnreadEmpty = activeTab === "UNREAD" && unreadCount === 0;

  if (isLoading) {
    return (
      <div className="flex min-h-75 items-center justify-center text-sm text-text-secondary">
        Loading notifications...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {error && (
        <StatusBanner variant="error" className="flex w-full">
          {error}
        </StatusBanner>
      )}

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-heading text-text-primary">Notifications</h1>
          <p className="text-body text-text-secondary">
            {isUnreadEmpty
              ? "Unread updates."
              : "Updates on your tickets and approvals."}
          </p>
        </div>

        {/* Tombol Mark All as Read */}
        {unreadCount > 0 && (
          <AppButton
            type="button"
            variant="secondary"
            onClick={markAllAsRead}
            className="w-full sm:w-auto"
          >
            Mark All as Read
          </AppButton>
        )}
      </div>

      {/* Empty State: Tidak ada notifikasi sama sekali (Admin & Agent) */}
      {!hasAnyNotifications ? (
        <Card className="flex flex-col gap-1 rounded-surface border border-border bg-surface p-5 shadow-none">
          <span className="text-[11px] font-semibold tracking-wide text-primary uppercase">
            All Caught Up
          </span>
          <h2 className="text-base font-semibold text-text-primary">
            No new notifications
          </h2>
          <p className="text-xs text-text-secondary">
            New updates will appear here.
          </p>
        </Card>
      ) : isUnreadEmpty ? (
        /* Empty State: Tab Unread kosong */
        <div className="flex flex-col gap-4">
          <div className="rounded-control border border-primary/20 bg-primary-soft/50 px-4 py-3.5 text-sm">
            <p className="font-semibold text-primary">
              No unread notifications
            </p>
            <p className="mt-0.5 text-xs text-primary/90">
              You&apos;re all caught up.
            </p>
          </div>

          <AppButton
            type="button"
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => setActiveTab("ALL")}
          >
            View All Notifications
          </AppButton>
        </div>
      ) : (
        /* Filter Tabs & List */
        <div className="flex flex-col gap-4 md:rounded-surface md:border md:border-border md:bg-surface md:p-5">
          {/* Filter Tabs: All / Unread (n) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("ALL")}
              className={cn(
                "rounded-control px-3.5 py-2 text-sm font-medium transition-colors",
                activeTab === "ALL"
                  ? "bg-primary text-white"
                  : "border border-border bg-surface text-text-primary hover:bg-background",
              )}
            >
              All
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("UNREAD")}
              className={cn(
                "rounded-control px-3.5 py-2 text-sm font-medium transition-colors",
                activeTab === "UNREAD"
                  ? "bg-primary text-white"
                  : "border border-border bg-surface text-text-primary hover:bg-background",
              )}
            >
              {unreadCount > 0 ? `Unread (${unreadCount})` : "Unread"}
            </button>
          </div>

          {/* Notification List */}
          <div className="flex flex-col gap-3">
            {filteredNotifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onMarkAsRead={markAsRead}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
