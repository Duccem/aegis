import type { Server } from "http";
import type { Worker } from "bullmq";
import { createAppRuntime } from "./runtime";

const role = process.env.ROLE ?? "all"; // 'api' | 'worker' | 'schedules' | 'all'
const port = Number(process.env.PORT ?? 3000);
const connection = {
  host: process.env.REDIS_HOST ?? "127.0.0.1",
  port: Number(process.env.REDIS_PORT ?? 6379),
  maxRetriesPerRequest: null,
};

async function main() {
  const runtime = createAppRuntime(connection);
  let server: Server | undefined;
  let workers: Worker[] = [];

  if (role === "schedules") {
    await runtime.registerSchedules();
    await runtime.close();
    process.exit(0);
  }

  if (role === "api" || role === "all") {
    server = runtime.http.listen(port, () => {
      console.log(`HTTP listening on :${port}`);
    });
  }

  if (role === "worker" || role === "all") {
    // En 'all' (desarrollo local) conviene sincronizar schedules al arrancar
    if (role === "all") {
      await runtime.registerSchedules();
    }
    workers = runtime.startWorkers();
    console.log(`Workers started (${workers.length})`);
  }

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down...`);
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server!.close((err) => (err ? reject(err) : resolve())),
      );
    }
    await runtime.close(workers);
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

