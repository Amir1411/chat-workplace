import { verifyJwt } from "../lib/jwt";

export type AuthedSocketData = {
  auth: { userId: string; email: string };
};

export function socketAuthMiddleware(socket: any, next: any) {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Missing auth token"));

    const payload = verifyJwt(token);
    socket.data.auth = { userId: payload.userId, email: payload.email };

    next();
  } catch {
    next(new Error("Invalid auth token"));
  }
}
