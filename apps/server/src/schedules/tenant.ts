import { CronRouter } from "@aegis/jobs/bullmq-cron-app";

export const tenantScheduler = new CronRouter();

tenantScheduler.cron("renew-token", { pattern: "* 2 * * *" }, async (job) => {
  console.log(job.id);
});

