// src/infra/runtime.ts
import express, { type Express } from "express";
import { ENV } from "./env.server";
import { toNodeHandler } from "better-auth/node";
import { Queue, type Worker } from "bullmq";
import cors from "cors";
import { EventApp, type EventJobData } from "@aegis/jobs/bullmq-event-app";
import { CronApp } from "@aegis/jobs/bullmq-cron-app";
import { auth } from "./config/services";
import { errorHandler } from "./contexts/shared/infrastructure/error-catch";

export interface AppRuntime {
  http: Express;
  cronQueue: Queue;
  eventQueue: Queue<EventJobData>;
  registerSchedules: () => Promise<void>;
  startWorkers: () => Worker[];
  close: (workers?: Worker[]) => Promise<void>;
}

export function createAppRuntime(
  connection: Queue["opts"]["connection"],
): AppRuntime {
  // 1. HTTP (Express)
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
  http.use(errorHandler);

  // 2. Colas
  const cronQueue = new Queue("cron-jobs", { connection });
  const eventQueue = new Queue<EventJobData>("domain-events", { connection });

  // 3. CronApp
  const cronApp = new CronApp(cronQueue, connection);

  // 4. EventApp + Bus
  const eventApp = new EventApp(eventQueue, connection);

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

