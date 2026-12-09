import type { SerializedDomainEvent } from "@aegis/domain/event";
import { Job, Worker, type ConnectionOptions } from "bullmq";
import type { SubscriberRouting } from "./subscriber-routing";
import type { DomainEventRegistry } from "./event-registry";

export class BullMQDomainEventConsumer {
  private readonly workers: Worker<SerializedDomainEvent>[] = [];

  constructor(
    private readonly routing: SubscriberRouting,
    private readonly registry: DomainEventRegistry,
    private readonly connection: ConnectionOptions,
    private readonly concurrency = 5,
  ) {}

  start(): void {
    for (const subscriber of this.routing.allSubscribers()) {
      const worker = new Worker<SerializedDomainEvent>(
        this.routing.queueNameFor(subscriber),
        async (job: Job<SerializedDomainEvent>) => {
          const event = this.registry.deserialize(job.data);
          await subscriber.handle(event);
        },
        { connection: this.connection, concurrency: this.concurrency },
      );

      worker.on("failed", (job, err) => {
        const exhausted = job && job.attemptsMade >= (job.opts.attempts ?? 1);
        console.error(
          `[${subscriber.name()}] ${job?.name} falló (intento ${job?.attemptsMade})` +
            (exhausted ? " — reintentos agotados" : ""),
          err,
        );
      });

      this.workers.push(worker);
    }
  }

  async stop(): Promise<void> {
    await Promise.all(this.workers.map((w) => w.close()));
  }
}

