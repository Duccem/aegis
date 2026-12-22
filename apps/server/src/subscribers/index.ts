import type { EventApp } from "@aegis/jobs/bullmq-event-app";
import { tenantSubscriberRouter } from "./tenant";

export const registerSubscribers = (app: EventApp) => {
  app.mount("tenant", tenantSubscriberRouter);
};

