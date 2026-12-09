import type { DomainEventBus, EventStore } from "@aegis/domain/event";
import { Queue, Worker, type ConnectionOptions } from "bullmq";

export class OutboxRelay {
  private readonly queue: Queue;
  private worker?: Worker;

  constructor(
    private readonly store: EventStore,
    private readonly bus: DomainEventBus,
    private readonly connection: ConnectionOptions,
    private readonly batchSize = 100,
  ) {
    this.queue = new Queue("outbox-relay", { connection });
  }

  async start(everyMs = 1_000): Promise<void> {
    // Job scheduler de BullMQ (v5.16+): un único tick aunque haya varias instancias
    await this.queue.upsertJobScheduler("outbox-tick", { every: everyMs });

    this.worker = new Worker(
      "outbox-relay",
      async () => {
        await this.store.consume(this.batchSize, (events) =>
          this.bus.publish(events),
        );
      },
      { connection: this.connection, concurrency: 1 },
    );
  }

  async stop(): Promise<void> {
    await this.worker?.close();
    await this.queue.close();
  }
}
