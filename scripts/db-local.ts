/**
 * Runs a real PostgreSQL server from npm binaries (no Docker needed).
 * Data lives in .pgdata/. Keep this running in its own terminal; Ctrl+C stops it.
 */
import "./load-env";
import { existsSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

const url = new URL(process.env.PLATFORM_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/prisink_erp");
const dataDir = ".pgdata";

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  port: Number(url.port || 5432),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  authMethod: "scram-sha-256",
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: () => {},
});

async function main() {
  if (!existsSync(`${dataDir}/PG_VERSION`)) {
    console.log("Initialising new Postgres cluster in .pgdata ...");
    await pg.initialise();
  }
  await pg.start();
  console.log(`Postgres running on port ${url.port || 5432}. Press Ctrl+C to stop.`);

  const shutdown = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  // Keep the process alive.
  setInterval(() => {}, 1 << 30);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
