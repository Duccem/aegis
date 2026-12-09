import { Entity } from "./entity";
import type { DomainEvent } from "./event";

export abstract class AggregateRoot extends Entity {
  protected domainEvents: DomainEvent[] = [];

  record(event: DomainEvent): void {
    this.domainEvents.push(event);
  }

  pull(): DomainEvent[] {
    return this.domainEvents;
  }

  clear(): void {
    this.domainEvents = [];
  }
}

