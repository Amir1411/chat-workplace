/**
 * Simple in-memory store (single server). For scaling use Redis.
 */
export class OnlineStore {
  private userSockets = new Map<string, Set<string>>();

  add(userId: string, socketId: string) {
    const set = this.userSockets.get(userId) ?? new Set<string>();
    set.add(socketId);
    this.userSockets.set(userId, set);
  }

  remove(userId: string, socketId: string) {
    const set = this.userSockets.get(userId);
    if (!set) return;
    set.delete(socketId);
    if (set.size === 0) this.userSockets.delete(userId);
  }

  getSockets(userId: string): string[] {
    return Array.from(this.userSockets.get(userId) ?? []);
  }

  isOnline(userId: string): boolean {
    return (this.userSockets.get(userId)?.size ?? 0) > 0;
  }
}

export const onlineStore = new OnlineStore();
