import { DomainEvent, type DomainEventAttributes } from "@aegis/domain/event";

export type MailboxCreatedEventAttributes = {
  mailboxId: string;
};

export class MailboxCreatedEvent extends DomainEvent {
  static EVENT_NAME = "tenant.mailbox.created";

  constructor(
    private readonly mailboxId: string,
    eventId?: string,
    occurredOn?: Date,
  ) {
    super(MailboxCreatedEvent.EVENT_NAME, eventId, occurredOn);
  }

  toPrimitives(): MailboxCreatedEventAttributes {
    return {
      mailboxId: this.mailboxId,
    };
  }

  static fromPrimitives(
    eventId: string,
    occurredOn: Date,
    attributes: DomainEventAttributes,
  ): MailboxCreatedEvent {
    return new MailboxCreatedEvent(attributes.mailboxId as string, eventId, occurredOn);
  }
}

