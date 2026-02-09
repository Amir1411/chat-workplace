import React, { useState, useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { authStore } from "../../core/http/authStore";
import { authService } from "../../core/http/services";
import { UserContext } from "./";
import { disconnectSocket } from "../../core/socket/socketClient";

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const [authed, setAuthed] = useState(() => Boolean(authStore.get()));
  const [error, setError] = useState<string | null>(null);

  const handleLogin = useCallback(async (email: string, password: string) => {
    try {
      setError(null);
      const session = await authService.login(email, password);
      authStore.set(session);
      setAuthed(true);
    } catch (error) {
      console.error(error);
      setError("Login failed");
    }
  }, []);

  const handleRegister = useCallback(
    async (email: string, name: string, password: string) => {
      try {
        setError(null);
        const session = await authService.register(email, name, password);
        authStore.set(session);
        setAuthed(true);
      } catch (error) {
        console.error(error);
        setError("Registration failed");
      }
    },
    [],
  );

  const handleLogout = useCallback(() => {
    authStore.clear();
    disconnectSocket();
    setAuthed(false);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      currentUser: authStore.get()?.user || null,
      isAuthenticated: authed,
      error,
      handleLogin,
      handleLogout,
      handleRegister,
      clearError,
    }),
    [authed, error, handleLogin, handleLogout, handleRegister, clearError],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
