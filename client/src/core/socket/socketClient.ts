import { io, Socket } from "socket.io-client";
import { env } from "../../config/env";
import { authStore } from "../http/authStore";

let socket: Socket | null = null;

export function disconnectSocket(): void {
  if (socket) {
    console.log("Disconnecting socket:", socket.id);
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

export function reconnectSocket(): void {
  disconnectSocket();
}

// Implement token refresh and socket reconnection later
// async function refreshTokenAndReconnect(): Promise<void> {
//   try {
//     // Call hypothetical refresh endpoint
//     const response = await fetch("/auth/refresh", {
//       method: "POST",
//       headers: { Authorization: `Bearer ${authStore.get()?.token}` },
//     });

//     if (response.ok) {
//       const { token } = await response.json();
//       const currentSession = authStore.get();

//       if (currentSession) {
//         authStore.set({ ...currentSession, token });
//         reconnectSocket(); // This will create new connection with fresh token
//       }
//     } else {
//       throw new Error("Refresh failed");
//     }
//   } catch (error) {
//     // Fallback to current implementation
//     authStore.clear();
//     disconnectSocket();
//     window.location.reload();
//   }
// }

async function refreshTokenAndReconnect(): Promise<void> {
  try {
    // Since there's no refresh token endpoint, we need to handle token expiry
    // by clearing the auth store and forcing user to re-login
    console.warn("Token expired. Redirecting to login...");
    authStore.clear();
    disconnectSocket();

    // Reload the page to trigger re-authentication
    // This will cause the app to show login screen
    window.location.reload();
  } catch (error) {
    console.error("Token refresh failed:", error);
    authStore.clear();
    disconnectSocket();
    window.location.reload();
  }
}

export function getSocket(): Socket {
  if (socket?.connected) {
    return socket;
  }

  const session = authStore.get();
  if (!session?.token) {
    throw new Error("Not authenticated");
  }

  // Clean up existing socket if it exists but is not connected
  if (socket && !socket.connected) {
    socket.removeAllListeners();
    socket.disconnect();
  }

  socket = io(env.API_BASE_URL, {
    auth: {
      token: session.token,
    },
  });

  socket.on("connect", () => {
    console.log("Socket connected:", socket?.id);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected");
  });

  socket.on("connect_error", (err) => {
    console.error("Socket connect error:", err.message);
    if (err.message.includes("token") || err.message.includes("auth")) {
      // Token expired, need to refresh and reconnect
      refreshTokenAndReconnect();
    }
  });

  return socket;
}
