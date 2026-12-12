import { PgBoss } from "pg-boss";
import { platformDb } from "@/lib/db/platform";
import { logger } from "@/lib/logger";

/**
 * Background jobs on pg-boss (same Postgres, schema "pgboss"). Jobs run in the worker
 * process (src/worker.ts) with the platform connection, because they act across tenants.
 * Each job must be safe to run twice.
 */

interface ScheduledJob {
  name: string;
  /** Cron expression, evaluated in Africa/Lusaka time. */
  cron: string;
  handler: () => Promise<void>;
}

const IDEMPOTENCY_KEY_RETENTION_DAYS = 30;

export const scheduledJobs: ScheduledJob[] = [
  {
    name: "maintenance.purge-idempotency-keys",
    cron: "30 2 * * *",
    async handler() {
      const cutoff = new Date(Date.now() - IDEMPOTENCY_KEY_RETENTION_DAYS * 24 * 60 * 60 * 1000);
      const { count } = await platformDb.idempotencyKey.deleteMany({ where: { createdAt: { lt: cutoff } } });
      logger.info({ count }, "purged old idempotency keys");
    },
  },
  {
    name: "tenancy.expire-invitations",
    cron: "0 * * * *",
    async handler() {
      const { count } = await platformDb.invitation.updateMany({
        where: { status: "PENDING", expiresAt: { lt: new Date() } },
        data: { status: "EXPIRED" },
      });
      if (count > 0) logger.info({ count }, "expired invitations");
    },
  },
];

export async function startWorker(connectionString: string): Promise<PgBoss> {
  const boss = new PgBoss(connectionString);
  boss.on("error", (err: unknown) => logger.error({ err }, "pg-boss error"));
  await boss.start();

  for (const job of scheduledJobs) {
    await boss.createQueue(job.name);
    await boss.schedule(job.name, job.cron, null, { tz: "Africa/Lusaka" });
    await boss.work(job.name, async () => {
      const started = Date.now();
      await job.handler();
      logger.info({ job: job.name, ms: Date.now() - started }, "job finished");
    });
  }
  logger.info({ jobs: scheduledJobs.map((j) => j.name) }, "worker started");
  return boss;
}
