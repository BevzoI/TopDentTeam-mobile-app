import React, {
    createContext,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import API from "../api/api";
import { AuthContext } from "./AuthContext";

type NotificationState = {
  news: boolean;
  chat: boolean;
  poll: boolean;
  courses: boolean;
  events: boolean;
  weekend: boolean;
};

type NotificationsContextType = {
  notifications: NotificationState;
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  clearNotification: (type: keyof NotificationState) => Promise<void>;
};

const defaultNotifications: NotificationState = {
  news: false,
  chat: false,
  poll: false,
  courses: false,
  events: false,
  weekend: false,
};

export const NotificationsContext = createContext<NotificationsContextType>({
  notifications: defaultNotifications,
  unreadCount: 0,
  refreshNotifications: async () => {},
  clearNotification: async () => {},
});

export const NotificationsProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { user } = useContext(AuthContext);
  const [notifications, setNotifications] =
    useState<NotificationState>(defaultNotifications);

  const refreshNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications(defaultNotifications);
      return;
    }

    try {
      const res = await API.get("/users/me/notifications");

      if (res.data?.status === "success") {
        setNotifications({
          news: !!res.data.data.news,
          chat: !!res.data.data.chat,
          poll: !!res.data.data.poll,
          courses: !!res.data.data.courses,
          events: !!res.data.data.events,
          weekend: !!res.data.data.weekend,
        });
      }
    } catch (error) {
      console.log("Refresh notifications error:", error);
    }
  }, [user?.id]);

  const clearNotification = useCallback(
    async (type: keyof NotificationState) => {
      try {
        const res = await API.patch("/users/me/notifications", { type });

        if (res.data?.status === "success") {
          setNotifications({
            news: !!res.data.data.news,
            chat: !!res.data.data.chat,
            poll: !!res.data.data.poll,
            courses: !!res.data.data.courses,
            events: !!res.data.data.events,
            weekend: !!res.data.data.weekend,
          });
        } else {
          setNotifications((prev) => ({ ...prev, [type]: false }));
        }
      } catch (error) {
        console.log("Clear notification error:", error);
        setNotifications((prev) => ({ ...prev, [type]: false }));
      }
    },
    [],
  );

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  const unreadCount = useMemo(
    () => Object.values(notifications).filter(Boolean).length,
    [notifications],
  );

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        refreshNotifications,
        clearNotification,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};
