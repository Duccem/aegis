# Aggregates

Aggregates group related [Entities](./entities.md) and [Value Objects](./value-objects.md) under a single consistency boundary. The **aggregate root** is the entry point for all external access and state changes, enforcing [Invariants](./invariants.md) and recording [Domain Events](./domain-events.md) when state transitions occur.

## Base class

`AggregateRoot` lives in `packages/domain/src/aggregate.ts` and is imported from `@aegis/domain/aggregate`. It extends `Entity`, so every aggregate root has an `id`, `equals`, and `getId`.

### `AggregateRoot`

| Member | Description |
| --- | --- |
| `protected domainEvents: DomainEvent[]` | Internal buffer of events recorded by the aggregate (starts empty). |
| `record(event: DomainEvent): void` | Appends a domain event to `domainEvents`. |
| `pull(): DomainEvent[]` | Returns the recorded `domainEvents` array. |
| `clear(): void` | Empties `domainEvents` by resetting it to `[]`. |

> **Note:** `pull()` returns the recorded events array without clearing it. Call `clear()` explicitly after publishing if the same aggregate instance will continue recording events.

## Examples

### Defining an aggregate root

`Tenant` owns a collection of `Mailbox` entities and records `TenantConnectedEvent` and `MailboxCreatedEvent` when modified. See `packages/aegis/src/tenant/domain/tenant.ts`:

```typescript
import { AggregateRoot } from "@aegis/domain/aggregate";
import { Mailbox, type MailboxStatuses } from "./mailbox";
import { TenantConnectedEvent } from "./tenant-connected-event";
import { MailboxCreatedEvent } from "./mailbox-created-event";

export class Tenant extends AggregateRoot {
  constructor(
    id: TenantId,
    public organizationId: TenantOrganizationId,
    public provider: TenantProvider,
    public externalTenantId: TenantExternalId,
    public displayName: TenantDisplayName,
    public primaryDomain: TenantPrimaryDomain,
    public verifiedDomains: TenantVerifiedDomains,
    public status: TenantStatus,
    public connectedByUserId: TenantConnectedByUserId,
    public connectedAt: TenantConnectedAt | null,
    public disconnectedAt: TenantDisconnectedAt | null,
    public lastError: TenantLastError | null,
    public lastErrorAt: TenantLastErrorAt | null,
    public settings: TenantSetting,
    public createdAt: TenantCreatedAt,
    public updatedAt: TenantUpdatedAt,
    public mailboxes: Mailbox[] | null,
  ) {
    super(id);
  }

  static create(
    id: string,
    organizationId: string,
    provider: MailProviders,
    externalTenantId: string,
    displayName: string,
    primaryDomain: string,
    verifiedDomains: string[],
    connectedByUserId: string,
    now: Date,
  ) {
    return new Tenant(
      TenantId.fromString(id),
      TenantOrganizationId.fromString(organizationId),
      TenantProvider.fromValue(provider),
      TenantExternalId.fromString(externalTenantId),
      TenantDisplayName.fromString(displayName),
      TenantPrimaryDomain.fromString(primaryDomain),
      TenantVerifiedDomains.fromArray(verifiedDomains),
      TenantStatus.fromValue(TenantStatuses.pending),
      TenantConnectedByUserId.fromString(connectedByUserId),
      null,
      null,
      null,
      null,
      TenantSetting.initialize(),
      TenantCreatedAt.fromDate(now),
      TenantUpdatedAt.fromDate(now),
      null,
    );
  }

  connect(now: Date) {
    this.connectedAt = TenantConnectedAt.fromDate(now);
    this.record(new TenantConnectedEvent(this.id.value, this.externalTenantId.value));
  }

  addMailbox(
    id: string,
    externalUserId: string,
    email: string,
    displayName: string,
    jobTitle: string,
    department: string,
    status: MailboxStatuses,
    now: Date,
  ) {
    if (!this.mailboxes) {
      this.mailboxes = [];
    }
    const mailbox = Mailbox.create(
      id,
      this.id.value,
      externalUserId,
      email,
      displayName,
      jobTitle,
      department,
      false,
      status,
      now,
    );
    this.mailboxes.push(mailbox);

    this.record(new MailboxCreatedEvent(mailbox.id.value, undefined, now));
  }
}
```

### Persisting and publishing recorded events

In a use case, save the aggregate through its [Repository](./repositories.md) and publish the events pulled from the aggregate via `DomainEventBus`:

```typescript
await this.repository.save(tenant);
await this.bus.publish(tenant.pull());
tenant.clear();
```
