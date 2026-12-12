import "../scripts/load-env";
import { startWorker } from "@/lib/jobs";
import { logger } from "@/lib/logger";

const connectionString = process.env.PLATFORM_DATABASE_URL;
if (!connectionString) {
  logger.fatal("PLATFORM_DATABASE_URL is not set");
  process.exit(1);
}

startWorker(connectionString)
  .then((boss) => {
    const shutdown = async () => {
      logger.info("worker stopping");
      await boss.stop({ graceful: true });
      process.exit(0);
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  })
  .catch((err: unknown) => {
    logger.fatal({ err }, "worker failed to start");
    process.exit(1);
  });
