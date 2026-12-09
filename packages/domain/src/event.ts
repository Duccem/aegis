export type DomainEventAttributes = { [key: string]: unknown };
export abstract class DomainEvent {
  public readonly occurredOn: Date;

  constructor(
    public readonly name: string,
    occurredOn?: Date,
  ) {
    this.occurredOn = occurredOn ?? new Date();
  }

  abstract toPrimitives(): DomainEventAttributes;
  static fromPrimitives: (
    occurredOn: Date,
    attributes: DomainEventAttributes,
  ) => DomainEvent;
}

export type DomainEventName<T extends DomainEvent> = Pick<T, "name">;

export abstract class DomainEventBus {
  abstract publish(event: DomainEvent[]): Promise<void>;
}

export abstract class DomainEventSubscriber<T extends DomainEvent> {
  abstract handle(event: T): Promise<void>;
  abstract subscribedTo(): DomainEventName<T>[];
  abstract name(): string;
}

export abstract class EventStore {
  abstract append(events: DomainEvent[]): Promise<void>;
  abstract consume(batch: number): Promise<DomainEvent[]>;
}

