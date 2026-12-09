import type { DomainEvent, DomainEventSubscriber } from "@aegis/domain/event";

export class SubscriberRouting {
  private readonly routes = new Map<string, string[]>();

  constructor(
    private readonly subscribers: DomainEventSubscriber<DomainEvent>[],
    private readonly prefix = "domain-events",
  ) {
    for (const subscriber of subscribers) {
      for (const { name } of subscriber.subscribedTo()) {
        const queues = this.routes.get(name) ?? [];
        queues.push(this.queueNameFor(subscriber));
        this.routes.set(name, queues);
      }
    }
  }

  queueNameFor(subscriber: DomainEventSubscriber<DomainEvent>): string {
    return `${this.prefix}.${subscriber.name()}`;
  }

  queuesFor(eventName: string): string[] {
    return this.routes.get(eventName) ?? [];
  }

  allSubscribers(): DomainEventSubscriber<DomainEvent>[] {
    return this.subscribers;
  }
}

