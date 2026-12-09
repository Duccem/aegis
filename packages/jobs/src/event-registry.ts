import type {
  DomainEvent,
  DomainEventClass,
  SerializedDomainEvent,
} from "@aegis/domain/event";

export class DomainEventRegistry {
  private readonly classes = new Map<string, DomainEventClass>();

  register(eventName: string, eventClass: DomainEventClass): this {
    this.classes.set(eventName, eventClass);
    return this;
  }

  serialize(event: DomainEvent): SerializedDomainEvent {
    return {
      eventId: event.id,
      eventName: event.name,
      occurredOn: event.occurredOn.toISOString(),
      attributes: event.toPrimitives(),
    };
  }

  deserialize(data: SerializedDomainEvent): DomainEvent {
    const eventClass = this.classes.get(data.eventName);
    if (!eventClass) {
      throw new Error(
        `No hay clase registrada para el evento "${data.eventName}"`,
      );
    }
    return eventClass.fromPrimitives(
      data.eventId,
      new Date(data.occurredOn),
      data.attributes,
    );
  }
}

