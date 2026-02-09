export type SessionUser = { id: string; name: string; email: string };
export type Session = { token: string; user: SessionUser };

const KEY = "chat.session.v1";

let mem: Session | null = null;

export const authStore = {
  get(): Session | null {
    if (mem) {
      return mem;
    }

    const raw = localStorage.getItem(KEY);
    if (!raw) {
      return null;
    }

    try {
      mem = JSON.parse(raw) as Session;
      return mem;
    } catch {
      return null;
    }
  },

  set(session: Session) {
    mem = session;
    localStorage.setItem(KEY, JSON.stringify(session));
  },

  clear() {
    mem = null;
    localStorage.removeItem(KEY);
  },
};
