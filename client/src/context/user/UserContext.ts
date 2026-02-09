import { createContext } from "react";
import type { SessionUser } from "../../core/http/authStore";

interface UserContextType {
  currentUser: SessionUser | null;
  isAuthenticated: boolean;
  error: string | null;
  handleLogin: (email: string, password: string) => Promise<void>;
  handleLogout: () => void;
  handleRegister: (
    email: string,
    name: string,
    password: string,
  ) => Promise<void>;
  clearError: () => void;
}

export const UserContext = createContext<UserContextType | undefined>(
  undefined,
);
