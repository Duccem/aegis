import type { CronApp } from "@aegis/jobs/bullmq-cron-app";
import { tenantScheduler } from "./tenant";

export const registerSchedules = (app: CronApp) => {
  app.mount("tenant", tenantScheduler);
};
