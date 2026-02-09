import { Request, Response, NextFunction } from "express";
import { verifyJwt } from "../lib/jwt";

export type AuthedRequest = Request & {
  user?: { userId: string; email: string };
};

export function authMiddleware(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing Bearer token" });
  }

  const token = header.slice("Bearer ".length);
  try {
    const payload = verifyJwt(token);
    req.user = { userId: payload.userId, email: payload.email };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}
