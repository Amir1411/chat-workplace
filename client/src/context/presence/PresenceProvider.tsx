import { useEffect, useState, useCallback, useMemo } from "react";
import { getSocket } from "../../core/socket/socketClient";
import { useUser } from "../../hooks/useUser";
import { PresenceContext } from "./PresenceContext";

export const PresenceProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [userLastSeen, setUserLastSeen] = useState<Record<string, string>>({});
  const { isAuthenticated } = useUser();

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = getSocket();

    const handleUserOnline = (data: { userId: string; lastSeenAt: string }) => {
      setOnlineUsers((prev) => new Set([...prev, data.userId]));
      setUserLastSeen((prev) => ({ ...prev, [data.userId]: data.lastSeenAt }));
    };

    const handleUserOffline = (data: {
      userId: string;
      lastSeenAt: string;
    }) => {
      setOnlineUsers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(data.userId);
        return newSet;
      });
      setUserLastSeen((prev) => ({ ...prev, [data.userId]: data.lastSeenAt }));
    };

    const handleStatusUpdate = (
      statusMap: Record<
        string,
        { isOnline: boolean; lastSeenAt: string | null }
      >,
    ) => {
      const newOnlineUsers = new Set<string>();
      const newLastSeen: Record<string, string> = {};

      Object.entries(statusMap).forEach(([userId, status]) => {
        if (status.isOnline) {
          newOnlineUsers.add(userId);
        }
        if (status.lastSeenAt) {
          newLastSeen[userId] = status.lastSeenAt;
        }
      });

      setOnlineUsers(newOnlineUsers);
      setUserLastSeen((prev) => ({ ...prev, ...newLastSeen }));
    };

    socket.on("presence:user_online", handleUserOnline);
    socket.on("presence:user_offline", handleUserOffline);
    socket.on("presence:status_update", handleStatusUpdate);

    return () => {
      socket.off("presence:user_online", handleUserOnline);
      socket.off("presence:user_offline", handleUserOffline);
      socket.off("presence:status_update", handleStatusUpdate);
    };
  }, [isAuthenticated]);

  const isUserOnline = useCallback(
    (userId: string) => onlineUsers.has(userId),
    [onlineUsers],
  );

  const getUserLastSeen = useCallback(
    (userId: string) => userLastSeen[userId] || null,
    [userLastSeen],
  );

  const requestPresenceStatus = useCallback(
    (userIds: string[]) => {
      if (!isAuthenticated || userIds.length === 0) return;

      const socket = getSocket();
      socket.emit("presence:get_status", userIds);
    },
    [isAuthenticated],
  );

  const value = useMemo(
    () => ({
      onlineUsers,
      userLastSeen,
      isUserOnline,
      getUserLastSeen,
      requestPresenceStatus,
    }),
    [
      onlineUsers,
      userLastSeen,
      isUserOnline,
      getUserLastSeen,
      requestPresenceStatus,
    ],
  );

  return (
    <PresenceContext.Provider value={value}>
      {children}
    </PresenceContext.Provider>
  );
};
