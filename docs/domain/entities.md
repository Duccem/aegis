# Entities

Entities represent domain objects that have a distinct identity that persists over time, even as their attributes change. Unlike [Value Objects](./value-objects.md), which are immutable and compared by their value, two entities are equal when they share the same `id`.

## Base class and helper

All primitives live in `packages/domain/src/entity.ts` and are imported from `@aegis/domain/entity`.

### `Entity`

| Member | Description |
| --- | --- |
| `readonly id: StringValueObject` | Unique identity of the entity, wrapped in a `StringValueObject`. |
| `constructor(id: StringValueObject)` | Initializes the entity with its identity. |
| `equals(entity?: Entity): boolean` | Returns `true` when `entity` is defined, has an `id`, and `this.id.equals(entity.id)` is `true`. |
| `getId(): StringValueObject` | Returns the entity's `id`. |

### `isEntity`

Type guard that checks whether an unknown value is an instance of `Entity`:

```typescript
export const isEntity = (obj: unknown): obj is Entity => {
  return obj instanceof Entity;
};
```

## When to use an Entity vs a Value Object or Aggregate

- **Value Object**: no identity, immutable, defined solely by its attributes (for example, `MailboxEmail` or `MailboxRiskScore`).
- **Entity**: has its own identity and lifecycle, typically owned and mutated through a parent aggregate (for example, `Mailbox`, owned by `Tenant`).
- **Aggregate Root**: an `Entity` that serves as the consistency boundary and entry point for mutations, and records [Domain Events](./domain-events.md) (for example, `Tenant` and `Subscription`).

## Example

See `packages/aegis/src/tenant/domain/mailbox.ts`:

```typescript
import { Entity } from "@aegis/domain/entity";
import {
  BooleanValueObject,
  NumberValueObject,
  StringValueObject,
} from "@aegis/domain/value-object";

export class MailboxId extends StringValueObject {}
export class MailboxTenantId extends StringValueObject {}
export class MailboxEmail extends StringValueObject {}
export class MailboxIsVip extends BooleanValueObject {}
export class MailboxRiskScore extends NumberValueObject {
  static initialize(): MailboxRiskScore {
    return new MailboxRiskScore(100);
  }
}

export class Mailbox extends Entity {
  constructor(
    id: MailboxId,
    public tenantId: MailboxTenantId,
    public externalUserId: MailboxExternalUserId,
    public email: MailboxEmail,
    public displayName: MailboxDisplayName,
    public jobTitle: MailboxJobTitle,
    public department: MailboxDepartment,
    public isVip: MailboxIsVip,
    public status: MailboxStatus,
    public riskScore: MailboxRiskScore,
    public riskScoreUpdatedAt: MailboxRiskScoreUpdatedAt,
    public cratedAt: MailboxCreatedAt,
    public updatedAt: MailboxUpdatedAt,
  ) {
    super(id);
  }

  static create(
    id: string,
    tenantId: string,
    externalUserId: string,
    email: string,
    displayName: string,
    jobTitle: string,
    department: string,
    isVip: boolean,
    status: MailboxStatuses,
    now: Date,
  ) {
    return new Mailbox(
      MailboxId.fromString(id),
      MailboxTenantId.fromString(tenantId),
      MailboxExternalUserId.fromString(externalUserId),
      MailboxEmail.fromString(email),
      MailboxDisplayName.fromString(displayName),
      MailboxJobTitle.fromString(jobTitle),
      MailboxDepartment.fromString(department),
      MailboxIsVip.fromValue(isVip),
      MailboxStatus.fromString(status),
      MailboxRiskScore.initialize(),
      MailboxRiskScoreUpdatedAt.fromDate(now),
      MailboxCreatedAt.fromDate(now),
      MailboxUpdatedAt.fromDate(now),
    );
  }
}
```

Use a [Mapper](./mappers.md) (such as `MailboxMapper`) to convert entities to and from primitive/persistence representations.
