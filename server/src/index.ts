import "reflect-metadata";
import dotenv from "dotenv";
dotenv.config();

import http from "http";
import { createApp } from "./app";
import { initDb } from "./lib/db";
import { initSocket } from "./socket";

async function main() {
  await initDb();

  const app = createApp();
  const server = http.createServer(app);

  initSocket(server);

  const port = Number(process.env.PORT || 4000);
  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
