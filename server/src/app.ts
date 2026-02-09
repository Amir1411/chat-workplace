import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth.routes";
import { chatRouter } from "./routes/chat.routes";
import { authMiddleware } from "./middleware/auth.middleware";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Simple health check
  app.get("/health", (_req, res) => res.json({ ok: true }));

  // API routes
  app.use("/auth", authRouter);
  app.use("/chat", authMiddleware, chatRouter);

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
