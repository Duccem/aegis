# Repositories

Repositories abstract persistence behind domain-facing interfaces so use cases and domain services can load and store aggregates without depending on Drizzle, SQL, or any specific storage driver.

## Contracts

All base contracts live in `packages/domain/src/repository.ts` and are imported from `@aegis/domain/repository`.

### `Repository`

Base class for repository contracts. Exposes `transacting(client)` so a `UnitOfWork` can attach a transaction client to multiple repositories for the duration of a transaction:

```typescript
export abstract class Repository {
  abstract transacting(client: unknown): void;
}
```

### `Transaction`

Placeholder type alias (`export type Transaction = unknown`) for infrastructure transaction handles without leaking driver types into the domain layer.

### `UnitOfWork<Repositories>`

Coordinates transactional execution across a named map of repositories:

```typescript
export abstract class UnitOfWork<
  Repositories extends Record<string, Repository>,
> {
  abstract transaction: <T = unknown>(
    callback: (repositories: Repositories) => Promise<T>,
  ) => Promise<T>;
}
```

### `Collection<T>`

Standard return shape for paginated or filtered list queries, combining the page of items with the total count:

```typescript
export type Collection<T> = {
  data: T[];
  total: number;
};
```

## Examples

### Defining a repository contract (domain layer)

Domain contracts extend `Repository` and speak strictly in domain types (entities, value objects, [Criteria](./criteria.md), `Pagination`, and `Collection<T>`). See `packages/aegis/src/tenant/domain/tenant-repository.ts`:

```typescript
import { type Collection, Repository } from "@aegis/domain/repository";
import type { Criteria, Pagination } from "@aegis/domain/criteria";
import type {
  Tenant,
  TenantExternalId,
  TenantId,
  TenantOrganizationId,
} from "./tenant";
import type { Mailbox, MailboxId } from "./mailbox";

export abstract class TenantRepository extends Repository {
  abstract save(tenant: Tenant): Promise<void>;
  abstract listByOrganization(
    orgId: TenantOrganizationId,
    pag: Pagination,
  ): Promise<Collection<Tenant>>;
  abstract findByExternalId(
    externalId: TenantExternalId,
    mailboxesCriteria?: Criteria,
  ): Promise<Tenant | null>;
  abstract find(id: TenantId): Promise<Tenant | null>;
  abstract findMailbox(mailboxId: MailboxId): Promise<Mailbox | null>;
}
```

### Implementing with Drizzle (infrastructure layer)

`@aegis/db/drizzle-repository` provides `DrizzleClient`, `DrizzleRepository`, and `DrizzleUnitOfWork`. Concrete repositories extend `DrizzleRepository`, implement the domain contract, and use [mappers](./mappers.md) to convert rows back and forth:

```typescript
import { DrizzleRepository } from "@aegis/db/drizzle-repository";
import type { TenantRepository } from "../domain/tenant-repository";
import { TenantId, TenantMapper, type Tenant, type TenantPrimitives } from "../domain/tenant";

export class DrizzleTenantRepository extends DrizzleRepository implements TenantRepository {
  async find(id: TenantId): Promise<Tenant | null> {
    const res = await this.database.query.mailTenants.findFirst({
      where: { id: id.value },
    });

    if (!res) return null;

    return TenantMapper.fromPrimitives(res as unknown as TenantPrimitives);
  }

  // ...save, listByOrganization, findByExternalId, findMailbox
}
```

> **Note:** `DrizzleRepository.database` throws `Error("No transaction client available")` if no client was passed to the constructor or injected via `transacting(...)`.

### Running multiple repositories in a transaction

`DrizzleUnitOfWork` opens a database transaction, calls `repository.transacting(transaction)` on every repository in the map, and passes them to the callback:

```typescript
import { DrizzleClient, DrizzleUnitOfWork } from "@aegis/db/drizzle-repository";
import { DrizzleTenantRepository } from "./tenant/infrastructure/drizzle-tenant-repository";
import { DrizzleSubscriptionRepository } from "./subscription/infrastructure/drizzle-subscription-repository";

const unitOfWork = new DrizzleUnitOfWork(
  {
    tenants: new DrizzleTenantRepository(),
    subscriptions: new DrizzleSubscriptionRepository(),
  },
  new DrizzleClient(db),
);

await unitOfWork.transaction(async ({ tenants, subscriptions }) => {
  await tenants.save(tenant);
  await subscriptions.save(subscription);
});
```
