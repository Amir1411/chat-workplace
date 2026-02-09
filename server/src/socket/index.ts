import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { socketAuthMiddleware } from "./auth";
import { registerPresenceEvents } from "./events/presence.events";
import { registerMessageEvents } from "./events/message.events";
import { registerReadEvents } from "./events/read.events";

export function initSocket(server: HttpServer) {
  const io = new Server(server, { cors: { origin: "*" } });

  io.use(socketAuthMiddleware);

  io.on("connection", async (socket) => {
    registerPresenceEvents(io, socket);
    registerMessageEvents(io, socket);
    registerReadEvents(io, socket);
  });

  return io;
}
