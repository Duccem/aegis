# Domain events

These generally represents state changes inside an aggregate or the source of true inside the system, have identity and a timestamp, usually this events dispatch other actions through subscribers that are listening this events, we named this events to represent `domain.change`.

## Example

```typescript
export type MailboxCreatedEventAttributes = {
  mailboxId: string;
};

export class MailboxCreatedEvent extends DomainEvent {
  static EVENT_NAME = "mailbox.created";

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
```

