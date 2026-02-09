import { Router } from "express";
import { z } from "zod";
import { AppDataSource } from "../lib/db";
import { User } from "../models/User";
import { hashPassword, verifyPassword } from "../lib/password";
import { signJwt } from "../lib/jwt";

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    name: z.string().min(1),
    password: z.string().min(6),
  });

  const parsed = schema.safeParse(req.body);
  console.log("Register request body:", parsed.error, parsed.error?.flatten());
  if (!parsed.success)
    return res.status(400).json({ error: parsed.error.flatten() });

  const { email, name, password } = parsed.data;
  const userRepo = AppDataSource.getRepository(User);

  const existing = await userRepo.findOne({ where: { email } });
  if (existing) return res.status(409).json({ error: "Email already exists" });

  const passwordHash = await hashPassword(password);

  const user = userRepo.create({ email, name, passwordHash });
  await userRepo.save(user);

  const token = signJwt({ userId: user.id, email: user.email });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name },
  });
});

authRouter.post("/login", async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password } = parsed.data;
  const userRepo = AppDataSource.getRepository(User);

  const user = await userRepo.findOne({ where: { email } });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });

  const token = signJwt({ userId: user.id, email: user.email });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name },
  });
});
