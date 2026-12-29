import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiFetch } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { formatDateTimeWIB } from "@/lib/dateFormat";

const NotificationContext = createContext(null);

function extractList(res) {
  if (Array.isArray(res)) return res;
  return res?.content || res?.items || res?.data || [];
}

function normalizeNotification(n) {
  return {
    id: n.id,
    title: n.title || n.type || "Notification",
    message: n.message || n.body || "",
    ticketId: n.ticketNumber || n.ticketCode || n.ticketId || n.entityId || "",
    time: n.createdAt ? formatDateTimeWIB(n.createdAt) : n.time || "",
    isRead: Boolean(n.isRead ?? n.read ?? Boolean(n.readAt)),
  };
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const [listRes, countRes] = await Promise.all([
        apiFetch("/api/notifications?unreadOnly=false&page=0&size=20"),
        apiFetch("/api/notifications/unread-count").catch(() => null),
      ]);

      const normalized = extractList(listRes).map(normalizeNotification);
      setNotifications(normalized);

      const serverCount =
        typeof countRes === "number"
          ? countRes
          : (countRes?.unreadCount ?? countRes?.count);
      setUnreadCount(
        typeof serverCount === "number"
          ? serverCount
          : normalized.filter((item) => !item.isRead).length,
      );
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load notifications.");
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    const load = async () => {
      try {
        const [listRes, countRes] = await Promise.all([
          apiFetch("/api/notifications?unreadOnly=false&page=0&size=20"),
          apiFetch("/api/notifications/unread-count").catch(() => null),
        ]);
        if (cancelled) return;

        const normalized = extractList(listRes).map(normalizeNotification);
        setNotifications(normalized);

        const serverCount =
          typeof countRes === "number"
            ? countRes
            : (countRes?.unreadCount ?? countRes?.count);
        setUnreadCount(
          typeof serverCount === "number"
            ? serverCount
            : normalized.filter((item) => !item.isRead).length,
        );
        setError("");
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || "Failed to load notifications.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const markAsRead = useCallback(async (id) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
      });
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err?.message || "Failed to mark notification as read.");
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await apiFetch("/api/notifications/read-all", {
        method: "PATCH",
      });
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true })),
      );
      setUnreadCount(0);
    } catch (err) {
      setError(err?.message || "Failed to mark all notifications as read.");
    }
  }, []);

  const value = {
    notifications: user ? notifications : [],
    unreadCount: user ? unreadCount : 0,
    isLoading: user ? isLoading : false,
    error: user ? error : "",
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider",
    );
  }
  return ctx;
}
