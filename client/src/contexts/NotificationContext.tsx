import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

export interface PlatformNotification {
  id: number;
  userId: number;
  category: "general" | "business";
  notificationType: string;
  title: string;
  body: string;
  isRead: boolean;
  entityType?: string | null;
  entityId?: string | null;
  actionUrl?: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
  updatedAt: string;
}

interface NotificationContextType {
  notifications: PlatformNotification[];
  generalNotifications: PlatformNotification[];
  businessNotifications: PlatformNotification[];
  unreadGeneralCount: number;
  unreadBusinessCount: number;
  statutoryUnreadCount: number;
  totalUnreadCount: number;
  isLoading: boolean;
  markAsRead: (id?: number, category?: "general" | "business" | "all") => Promise<void>;
  markAsUnread: (id: number) => Promise<void>;
  deleteNotification: (id: number) => Promise<void>;
  addNotification: (payload: {
    category: "general" | "business";
    notificationType?: string;
    title: string;
    body: string;
    actionUrl?: string;
    entityType?: string;
    entityId?: string;
    priority?: "low" | "normal" | "high" | "urgent";
  }) => Promise<void>;
  refetch: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const utils = trpc.useContext();
  const { isAuthenticated } = useAuth();
  const [localItems, setLocalItems] = useState<PlatformNotification[]>([]);

  // Query tRPC endpoints
  const { data: serverNotifications, isLoading, refetch } = trpc.notifications.listNotifications.useQuery(
    { category: "all" },
    { refetchInterval: 8000 }
  );

  const { data: serverCounts } = trpc.notifications.getUnreadCounts.useQuery(
    undefined,
    { refetchInterval: 8000 }
  );

  const { data: statutoryUnreadCountData } = trpc.notices.getUnreadCount.useQuery(
    undefined,
    { refetchInterval: 8000 }
  );

  // Sync server items to local state when updated
  useEffect(() => {
    if (serverNotifications) {
      setLocalItems(serverNotifications as PlatformNotification[]);
    }
  }, [serverNotifications]);

  // Additive realtime push: platform_notifications remains the durable
  // source of truth and the 8s polls above remain the reconciliation
  // fallback, so a dropped/blocked SSE connection degrades gracefully --
  // this only accelerates delivery when it's working.
  useEffect(() => {
    if (!isAuthenticated) return;
    const source = new EventSource("/api/notifications/stream");

    source.addEventListener("notification", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as PlatformNotification;
        setLocalItems((prev) => (prev.some((item) => item.id === payload.id) ? prev : [payload, ...prev]));
        utils.notifications.getUnreadCounts.invalidate();
      } catch (err) {
        console.warn("[Notifications] Failed to parse realtime event:", err);
      }
    });

    return () => source.close();
  }, [isAuthenticated, utils]);

  // Mutations
  const markReadMutation = trpc.notifications.markRead.useMutation({
    onSuccess: () => {
      utils.notifications.getUnreadCounts.invalidate();
      utils.notifications.listNotifications.invalidate();
    },
  });

  const markUnreadMutation = trpc.notifications.markUnread.useMutation({
    onSuccess: () => {
      utils.notifications.getUnreadCounts.invalidate();
      utils.notifications.listNotifications.invalidate();
    },
  });

  const deleteMutation = trpc.notifications.delete.useMutation({
    onSuccess: () => {
      utils.notifications.getUnreadCounts.invalidate();
      utils.notifications.listNotifications.invalidate();
    },
  });

  const addMutation = trpc.notifications.addNotification.useMutation({
    onSuccess: () => {
      utils.notifications.getUnreadCounts.invalidate();
      utils.notifications.listNotifications.invalidate();
    },
  });

  // Optimistic Handlers
  const markAsRead = useCallback(
    async (id?: number, category?: "general" | "business" | "all") => {
      setLocalItems((prev) =>
        prev.map((item) => {
          if (id) {
            return item.id === id ? { ...item, isRead: true } : item;
          }
          if (category && category !== "all") {
            return item.category === category ? { ...item, isRead: true } : item;
          }
          return { ...item, isRead: true };
        })
      );
      await markReadMutation.mutateAsync({ id, category });
    },
    [markReadMutation]
  );

  const markAsUnread = useCallback(
    async (id: number) => {
      setLocalItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: false } : item))
      );
      await markUnreadMutation.mutateAsync({ id });
    },
    [markUnreadMutation]
  );

  const deleteNotification = useCallback(
    async (id: number) => {
      const target = localItems.find((item) => item.id === id);
      if (target && target.category === "business") {
        toast.error("Business notifications are official communications and cannot be deleted. You may archive them.");
        return;
      }
      setLocalItems((prev) => prev.filter((item) => item.id !== id));
      try {
        await deleteMutation.mutateAsync({ id });
        toast.success("Notification removed");
      } catch (err) {
        toast.error((err as Error).message || "Cannot delete notification");
      }
    },
    [localItems, deleteMutation]
  );

  const addNotification = useCallback(
    async (payload: {
      category: "general" | "business";
      notificationType?: string;
      title: string;
      body: string;
      actionUrl?: string;
      entityType?: string;
      entityId?: string;
      priority?: "low" | "normal" | "high" | "urgent";
    }) => {
      const tempId = Date.now();
      const newItem: PlatformNotification = {
        id: tempId,
        userId: 0,
        category: payload.category,
        notificationType: payload.notificationType || "alert",
        title: payload.title,
        body: payload.body,
        isRead: false,
        actionUrl: payload.actionUrl || null,
        entityType: payload.entityType || null,
        entityId: payload.entityId || null,
        priority: payload.priority || "normal",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setLocalItems((prev) => [newItem, ...prev]);

      await addMutation.mutateAsync({
        category: payload.category,
        notificationType: payload.notificationType,
        title: payload.title,
        body: payload.body,
        actionUrl: payload.actionUrl,
        entityType: payload.entityType,
        entityId: payload.entityId,
        priority: payload.priority,
      });

      toast.info(`New ${payload.category === "business" ? "Business" : "Notification"}: ${payload.title}`);
    },
    [addMutation]
  );

  // Derived memoized counts & filtered lists
  const generalNotifications = useMemo(
    () => localItems.filter((n) => n.category === "general"),
    [localItems]
  );

  const businessNotifications = useMemo(
    () => localItems.filter((n) => n.category === "business"),
    [localItems]
  );

  // Sourced from getUnreadCounts (an unlimited, DB-computed count), not
  // derived from localItems -- listNotifications is capped at `limit`
  // (default 50), so deriving the badge from it would silently undercount
  // once a user has more than 50 platform notifications.
  const unreadGeneralCount = serverCounts?.general ?? 0;
  const unreadBusinessCount = serverCounts?.business ?? 0;

  const statutoryUnreadCount = statutoryUnreadCountData ?? 0;

  const totalUnreadCount = useMemo(
    () => unreadGeneralCount + unreadBusinessCount + statutoryUnreadCount,
    [unreadGeneralCount, unreadBusinessCount, statutoryUnreadCount]
  );

  return (
    <NotificationContext.Provider
      value={{
        notifications: localItems,
        generalNotifications,
        businessNotifications,
        unreadGeneralCount,
        unreadBusinessCount,
        statutoryUnreadCount,
        totalUnreadCount,
        isLoading,
        markAsRead,
        markAsUnread,
        deleteNotification,
        addNotification,
        refetch,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}
