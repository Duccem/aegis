import { DomainEvent, type DomainEventAttributes } from "@aegis/domain/event";

export type TenantConnectedEventAttributes = {
  tenantId: string;
  externalTenantId: string;
};

export class TenantConnectedEvent extends DomainEvent {
  static EVENT_NAME = "tenant.connected";

  constructor(
    private readonly tenantId: string,
    private readonly externalTenantId: string,
    eventId?: string,
    ocurredOn?: Date,
  ) {
    super(TenantConnectedEvent.EVENT_NAME, eventId, ocurredOn);
  }

  toPrimitives(): TenantConnectedEventAttributes {
    return {
      tenantId: this.tenantId,
      externalTenantId: this.externalTenantId,
    };
  }

  static fromPrimitives(eventId: string, occurredOn: Date, attributes: DomainEventAttributes): TenantConnectedEvent {
    return new TenantConnectedEvent(
      attributes.tenantId as string,
      attributes.externalTenantId as string,
      eventId,
      occurredOn,
    );
  }
}

