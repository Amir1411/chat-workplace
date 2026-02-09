import { http } from "./httpClient";
import type { Session } from "./authStore";

export const authService = {
  login(email: string, password: string) {
    return http<Session>("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
  },
  register(email: string, name: string, password: string) {
    return http<Session>("/auth/register", {
      method: "POST",
      body: { email, name, password },
      auth: false,
    });
  },
};

export type Contact = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  lastSeenAt?: string | null;
};

export const contactService = {
  list(query?: string) {
    const q = query?.trim() ? `?query=${encodeURIComponent(query.trim())}` : "";
    return http<{ contacts: Contact[] }>(`/chat/contacts${q}`);
  },
};
