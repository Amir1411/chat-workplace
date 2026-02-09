import type { Server, Socket } from "socket.io";
import { onlineStore } from "../../lib/onlineStore";
import { AppDataSource } from "../../lib/db";
import { User } from "../../models/User";

export function registerPresenceEvents(io: Server, socket: Socket) {
  const auth = socket.data.auth as { userId: string; email: string };

  onlineStore.add(auth.userId, socket.id);

  // update lastSeenAt on connect
  AppDataSource.getRepository(User)
    .update({ id: auth.userId }, { lastSeenAt: new Date() })
    .catch(() => {});

  socket.emit("presence:self", { online: true, userId: auth.userId });

  // Broadcast to other users that this user came online
  socket.broadcast.emit("presence:user_online", {
    userId: auth.userId,
    lastSeenAt: new Date().toISOString(),
  });

  socket.on("disconnect", async () => {
    onlineStore.remove(auth.userId, socket.id);

    const lastSeenAt = new Date();
    await AppDataSource.getRepository(User).update(
      { id: auth.userId },
      { lastSeenAt },
    );

    // Broadcast to other users that this user went offline
    socket.broadcast.emit("presence:user_offline", {
      userId: auth.userId,
      lastSeenAt: lastSeenAt.toISOString(),
    });
  });

  // Handle presence status requests
  socket.on("presence:get_status", async (userIds: string[]) => {
    const statusMap = userIds.reduce(
      (acc, userId) => {
        acc[userId] = {
          isOnline: onlineStore.isOnline(userId),
          lastSeenAt: null, // Could query from DB if needed
        };
        return acc;
      },
      {} as Record<string, { isOnline: boolean; lastSeenAt: string | null }>,
    );

    socket.emit("presence:status_update", statusMap);
  });
}
