# Invariants

The invariants are rules that our domain must follow always. They let us express business rules as reusable, composable predicates in `@aegis/domain/invariant` (implementing the specification pattern) instead of scattering conditional checks across aggregates and use cases.

## Building blocks

All primitives live in `packages/domain/src/invariant.ts` and are imported from `@aegis/domain/invariant`.

### `Predicate<T>`

A function that evaluates whether a candidate satisfies a rule:

```typescript
export interface Predicate<T> {
  (candidate: T): boolean;
}
```

### `DomainInvariant<T>`

Wraps a human-readable `message` and a `predicate`. Call `isSatisfiedBy(candidate)` to evaluate the rule, or combine invariants using the fluent methods `and`, `or`, and `not`:

| Member | Description |
| --- | --- |
| `message: string` | Description of the rule (typically used when reporting a violation). |
| `predicate: Predicate<T>` | Function evaluated against the candidate. |
| `isSatisfiedBy(candidate: T): boolean` | Returns `true` if the candidate satisfies the rule. |
| `and(other: DomainInvariant<T>): DomainInvariant<T>` | Satisfied when both invariants pass. |
| `or(other: DomainInvariant<T>): DomainInvariant<T>` | Satisfied when at least one invariant passes. |
| `not(): DomainInvariant<T>` | Satisfied when the invariant fails. |

### Composite invariants and helpers

For combining multiple rules or negating a rule with a dedicated message, `@aegis/domain/invariant` provides composite classes and matching helper functions:

| Helper | Class | Rule |
| --- | --- | --- |
| `and(message, ...invariants)` | `AndDomainInvariant<T>` | Every invariant must be satisfied (`every`). |
| `or(message, ...invariants)` | `OrDomainInvariant<T>` | At least one invariant must be satisfied (`some`). |
| `not(message, invariant)` | `NotDomainInvariant<T>` | The wrapped invariant must not be satisfied (`!`). |

> **Note:** The fluent methods (`a.and(b)`, `a.or(b)`, `a.not()`) reuse `a.message` on the returned composite invariant. Use the `and(...)`, `or(...)`, and `not(...)` helpers (or construct the composite classes directly) when you want a custom message for the combined rule.

## When to use invariants vs Value Objects

- **Value Objects** validate constraints on a single value at construction time (for example, an email format or non-negative number).
- **Invariants** express business rules spanning multiple attributes, states, or preconditions on an entity or aggregate (for example, whether a `Tenant` can transition to `connected` or whether a `Subscription` is eligible for renewal).

## Examples

### Defining invariants

You can instantiate `DomainInvariant<T>` directly or subclass it for rules that carry clear domain names:

```typescript
import { DomainInvariant } from "@aegis/domain/invariant";
import { TenantStatuses, type Tenant } from "./tenant";

export class TenantIsPending extends DomainInvariant<Tenant> {
  constructor() {
    super(
      "Tenant must be in pending status",
      (tenant) => tenant.status.value === TenantStatuses.pending,
    );
  }
}

export class PrimaryDomainIsVerified extends DomainInvariant<Tenant> {
  constructor() {
    super(
      "Primary domain must be included in verified domains",
      (tenant) => tenant.verifiedDomains.value.includes(tenant.primaryDomain.value),
    );
  }
}
```

### Composing invariants

Combine rules using the helper functions when you want a combined message, or with fluent methods when chaining inline:

```typescript
import { DomainInvariant, and, not, or } from "@aegis/domain/invariant";
import { TenantStatuses, type Tenant } from "./tenant";
import { TenantIsPending, PrimaryDomainIsVerified } from "./tenant-invariants";

const isDisconnected = new DomainInvariant<Tenant>(
  "Tenant must be disconnected",
  (tenant) => tenant.status.value === TenantStatuses.disconnected,
);

// Helper functions: custom message for the composed rule
export const canConnectTenant = and(
  "Tenant must be pending or disconnected with a verified primary domain",
  or(
    "Tenant must be pending or disconnected",
    new TenantIsPending(),
    isDisconnected,
  ),
  new PrimaryDomainIsVerified(),
);

// Negation helper
export const tenantIsNotConnected = not(
  "Tenant must not already be connected",
  new DomainInvariant<Tenant>(
    "Tenant is connected",
    (tenant) => tenant.status.value === TenantStatuses.connected,
  ),
);

// Fluent composition: keeps the left-hand invariant's message
const fluentRule = new TenantIsPending().and(new PrimaryDomainIsVerified());
```

### Enforcing an invariant

Evaluate the invariant inside an aggregate method or use case, and pair failures with a [Domain Error](./domain-errors.md) (or return them via `Result.failure`):

```typescript
import { DomainError } from "@aegis/domain/error";
import { Result } from "@aegis/domain/result";
import { canConnectTenant } from "./tenant-invariants";

export class TenantInvariantViolation extends DomainError {
  constructor(tenantId: string, reason: string) {
    super({ tenantId, reason });
  }

  get message(): string {
    return `Cannot connect tenant ${this.params.tenantId}: ${this.params.reason}`;
  }
}

// Inside a use case or domain service:
if (!canConnectTenant.isSatisfiedBy(tenant)) {
  return Result.failure(
    new TenantInvariantViolation(tenant.id.value, canConnectTenant.message),
  );
}
```
