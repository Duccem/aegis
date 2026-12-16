export type DomainEventAttributes = { [key: string]: unknown };
export abstract class DomainEvent {
  public readonly occurredOn: Date;
  public readonly id: string;

  constructor(
    public readonly name: string,
    id?: string,
    occurredOn?: Date,
  ) {
    this.id = id ? id : crypto.randomUUID();
    this.occurredOn = occurredOn ?? new Date();
  }

  abstract toPrimitives(): DomainEventAttributes;
  static fromPrimitives: (
    eventId: string,
    occurredOn: Date,
    attributes: DomainEventAttributes,
  ) => DomainEvent;
}

export type DomainEventClass = {
  fromPrimitives(
    eventId: string,
    occurredOn: Date,
    attributes: DomainEventAttributes,
  ): DomainEvent;
};

export type DomainEventName<T extends DomainEvent> = Pick<T, "name">;

export type SerializedDomainEvent = {
  eventId: string;
  eventName: string;
  occurredOn: string;
  attributes: DomainEventAttributes;
};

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
  abstract consume(
    batch: number,
    handler: (events: DomainEvent[]) => Promise<void>,
  ): Promise<number>;
}

