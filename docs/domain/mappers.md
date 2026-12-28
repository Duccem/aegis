# Mappers

Mappers translate between domain entities and external representations (database rows, primitive snapshots, or API DTOs). They keep persistence and serialization concerns out of our domain models so entities and value objects stay decoupled from infrastructure.

## Contract

The abstract contract lives in `packages/domain/src/mapper.ts` and is imported from `@aegis/domain/mapper`:

```typescript
import type { Entity } from "./entity";

export abstract class Mapper<T extends Entity> {
  abstract toDomain(raw: unknown): T;
  abstract toPersistence(entity: T): unknown;
  abstract toDTO(entity: T): unknown;
}
```

| Method | Purpose |
| --- | --- |
| `toDomain(raw: unknown): T` | Reconstructs a domain `Entity` (or `AggregateRoot`) from raw/persistence data, wrapping primitives back into Value Objects. |
| `toPersistence(entity: T): unknown` | Converts a domain entity into the shape expected by the persistence layer (for example, a database row). |
| `toDTO(entity: T): unknown` | Projects a domain entity into a transport/API object safe to return to callers. |

## Examples

### Implementing `Mapper<T>`

```typescript
import { Mapper } from "@aegis/domain/mapper";
import { Mailbox, MailboxMapper, type MailboxPrimitives } from "./mailbox";

export type MailboxDTO = {
  id: string;
  email: string;
  displayName: string;
  isVip: boolean;
  status: string;
};

export class MailboxDataMapper extends Mapper<Mailbox> {
  toDomain(raw: MailboxPrimitives): Mailbox {
    return MailboxMapper.fromPrimitives(raw);
  }

  toPersistence(entity: Mailbox): MailboxPrimitives {
    return MailboxMapper.toPrimitives(entity);
  }

  toDTO(entity: Mailbox): MailboxDTO {
    return {
      id: entity.id.value,
      email: entity.email.value,
      displayName: entity.displayName.value,
      isVip: entity.isVip.value,
      status: entity.status.value,
    };
  }
}
```

### Static primitive mappers in `@aegis/aegis`

In `packages/aegis`, domain models also define colocated static `fromPrimitives` / `toPrimitives` helper classes alongside the entity (for example, `TenantMapper`, `MailboxMapper`, and `SubscriptionMapper`). Repositories use them directly to hydrate entities from database rows and flatten them back for writes:

```typescript
import {
  MailboxId,
  MailboxTenantId,
  MailboxExternalUserId,
  MailboxEmail,
  MailboxDisplayName,
  MailboxJobTitle,
  MailboxDepartment,
  MailboxIsVip,
  MailboxStatus,
  MailboxRiskScore,
  MailboxRiskScoreUpdatedAt,
  MailboxCreatedAt,
  MailboxUpdatedAt,
  Mailbox,
  type MailboxPrimitives,
} from "./mailbox";

export class MailboxMapper {
  static fromPrimitives(primitives: MailboxPrimitives): Mailbox {
    return new Mailbox(
      MailboxId.fromString(primitives.id),
      MailboxTenantId.fromString(primitives.tenantId),
      MailboxExternalUserId.fromString(primitives.externalUserId),
      MailboxEmail.fromString(primitives.email),
      MailboxDisplayName.fromString(primitives.displayName),
      MailboxJobTitle.fromString(primitives.jobTitle),
      MailboxDepartment.fromString(primitives.department),
      MailboxIsVip.fromValue(primitives.isVip),
      MailboxStatus.fromString(primitives.status),
      MailboxRiskScore.fromValue(primitives.riskScore),
      MailboxRiskScoreUpdatedAt.fromDate(primitives.riskScoreUpdatedAt),
      MailboxCreatedAt.fromDate(primitives.createdAt),
      MailboxUpdatedAt.fromDate(primitives.updatedAt),
    );
  }

  static toPrimitives(mailbox: Mailbox): MailboxPrimitives {
    return {
      id: mailbox.id.value,
      tenantId: mailbox.tenantId.value,
      externalUserId: mailbox.externalUserId.value,
      email: mailbox.email.value,
      displayName: mailbox.displayName.value,
      jobTitle: mailbox.jobTitle.value,
      department: mailbox.department.value,
      isVip: mailbox.isVip.value,
      status: mailbox.status.value,
      riskScore: mailbox.riskScore.value,
      riskScoreUpdatedAt: mailbox.riskScoreUpdatedAt.value,
      createdAt: mailbox.cratedAt.value,
      updatedAt: mailbox.updatedAt.value,
    };
  }
}
```
