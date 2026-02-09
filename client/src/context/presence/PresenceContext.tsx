import { createContext } from "react";

export interface PresenceContextType {
  onlineUsers: Set<string>;
  userLastSeen: Record<string, string>;
  isUserOnline: (userId: string) => boolean;
  getUserLastSeen: (userId: string) => string | null;
  requestPresenceStatus: (userIds: string[]) => void;
}

export const PresenceContext = createContext<PresenceContextType | null>(null);
