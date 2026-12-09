import {
  DomainEvent,
  DomainEventBus,
  type SerializedDomainEvent,
} from "@aegis/domain/event";
import { type ConnectionOptions, type JobsOptions, Queue } from "bullmq";
import type { SubscriberRouting } from "./subscriber-routing";
import type { DomainEventRegistry } from "./event-registry";

const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: "exponential", delay: 1_000 },
  removeOnComplete: { age: 3_600, count: 1_000 },
  removeOnFail: { age: 7 * 24 * 3_600 }, // los fallidos quedan para inspección
};

export class BullMQDomainEventBus extends DomainEventBus {
  private readonly queues = new Map<string, Queue<SerializedDomainEvent>>();

  constructor(
    private readonly routing: SubscriberRouting,
    private readonly registry: DomainEventRegistry,
    private readonly connection: ConnectionOptions,
  ) {
    super();
  }

  async publish(events: DomainEvent[]): Promise<void> {
    const jobsByQueue = new Map<
      string,
      { name: string; data: SerializedDomainEvent; opts: JobsOptions }[]
    >();

    for (const event of events) {
      const data = this.registry.serialize(event);
      for (const queueName of this.routing.queuesFor(event.name)) {
        const jobs = jobsByQueue.get(queueName) ?? [];
        jobs.push({
          name: event.name,
          data,
          opts: {
            jobId: event.id,
            ...DEFAULT_JOB_OPTIONS,
          },
        });
        jobsByQueue.set(queueName, jobs);
      }
    }

    // addBulk es atómico dentro de una cola, pero no entre colas distintas
    await Promise.all(
      [...jobsByQueue].map(([queueName, jobs]) =>
        this.queue(queueName).addBulk(jobs),
      ),
    );
  }

  async close(): Promise<void> {
    await Promise.all([...this.queues.values()].map((q) => q.close()));
  }

  private queue(name: string): Queue<SerializedDomainEvent> {
    let queue = this.queues.get(name);
    if (!queue) {
      queue = new Queue<SerializedDomainEvent>(name, {
        connection: this.connection,
      });
      this.queues.set(name, queue);
    }
    return queue;
  }
}

