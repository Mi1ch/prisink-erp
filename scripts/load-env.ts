import { existsSync } from "node:fs";

// Scripts run outside Next.js, so load .env ourselves (Node >= 21.7).
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}
