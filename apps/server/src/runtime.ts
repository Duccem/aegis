// src/infra/runtime.ts
import express, { type Express } from "express";
import { ENV } from "./env.server";
import { toNodeHandler } from "better-auth/node";
import { Queue, type Worker } from "bullmq";
import cors from "cors";
import { BullMqEventBus, EventApp, type EventJobData } from "@aegis/jobs/bullmq-event-app";
import { CronApp } from "@aegis/jobs/bullmq-cron-app";
import { auth, container } from "./config/services";
import { errorHandlerMiddleware } from "./middlewares/error-catch";
import { DomainEventBus } from "@aegis/domain/event";
import { initializeContainer, registerPorts, registerUseCases } from "./config/container";
import { registerRoutes } from "./routers";
import { registerSubscribers } from "./subscribers";

export interface AppRuntime {
  http: Express;
  cronQueue: Queue;
  eventQueue: Queue<EventJobData>;
  registerSchedules: () => Promise<void>;
  startWorkers: () => Worker[];
  close: (workers?: Worker[]) => Promise<void>;
}

const queueConnection = {
  host: ENV.REDIS_HOST,
  port: ENV.REDIS_PORT,
  maxRetriesPerRequest: null,
};

export function createAppRuntime(): AppRuntime {
  const http = express();
  http.use(
    cors({
      origin: ENV.CORS_ORIGIN,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      credentials: true,
    }),
  );
  http.all("/api/auth{/*path}", toNodeHandler(auth));
  http.use(express.json());
  http.get("/health", (_req, res) => res.status(200).json({ status: "up" }));

  const cronQueue = new Queue("cron-jobs", {
    connection: queueConnection,
  });
  const cronApp = new CronApp(cronQueue, queueConnection);
  const eventQueue = new Queue<EventJobData>("domain-events", {
    connection: queueConnection,
  });
  const eventApp = new EventApp(eventQueue, queueConnection);

  container.registerInstance(DomainEventBus, new BullMqEventBus(eventQueue, eventApp.root));
  initializeContainer();
  registerPorts();
  registerUseCases();

  registerRoutes(http);
  registerSubscribers(eventApp);

  http.use(errorHandlerMiddleware);

  return {
    http,
    cronQueue,
    eventQueue,
    registerSchedules: () => cronApp.registerSchedules(),
    startWorkers: () => [cronApp.startWorker(5), eventApp.startWorker(10)],
    close: async (workers = []) => {
      await Promise.all(workers.map((w) => w.close()));
      await Promise.all([cronQueue.close(), eventQueue.close()]);
    },
  };
}

