# Results

`Result<R, E>` models the outcome of an operation explicitly as either a success carrying a value `R` or a failure carrying an error `E`. It pairs naturally with [Domain Errors](./domain-errors.md) so expected failure paths are encoded in return types instead of thrown as exceptions.

## Building blocks

All primitives live in `packages/domain/src/result.ts` and are imported from `@aegis/domain/result`.

### Classes and constructors

- `Result<R = void, E = Error>` — abstract base class with static factories `Result.success()` / `Result.success(value)` and `Result.failure(error)`.
- `Success<R = void>` — represents a successful outcome with `readonly value: R`.
- `Failure<E = Error>` — represents a failed outcome with `readonly error: E`.
- Shorthand helpers:
  - `ok<R>(value: R): Result<R | void, never>` — wraps `Result.success(value)`.
  - `failure<E>(error: E): Result<never, E>` — wraps `Result.failure(error)`.

### Methods on `Result<R, E>`

| Method | Description |
| --- | --- |
| `isSuccess(): this is Success<R>` | Type guard that narrows the result to `Success<R>`. |
| `isFailure(): this is Failure<E>` | Type guard that narrows the result to `Failure<E>`. |
| `match(onSuccess, onFail)` | Handles both branches and returns the corresponding callback result. |
| `map(fn)` | Transforms the success value while leaving failures unchanged. |
| `orElse(defaultValue)` | Returns the success value, or `defaultValue` on failure. |
| `orThrow(e)` | Returns the success value, or throws `e` (if truthy) / the stored error on failure. |

### Wrapping throwing code

Use `Result.run` for synchronous functions and `Result.runPromise` for async functions when integrating with code that throws:

| Static helper | Signature |
| --- | --- |
| `Result.run` | `Result.run<R, E>(closure: () => R): Result<R | void, E>` |
| `Result.runPromise` | `Result.runPromise<R, E>(closure: () => Promise<R>): Promise<Result<R | void, E>>` |

## Examples

### Returning `Result` from a use case

See `packages/aegis/src/tenant/application/use-cases/connect-tenant.ts`:

```typescript
import { Result } from "@aegis/domain/result";
import {
  InvalidTenantId,
  NotConnectionAttemptActive,
  TenantNotFound,
} from "../../domain/errors";

async connect(
  key: string,
  tenantId: string,
  provider: MailProviders,
): Promise<Result<void, NotConnectionAttemptActive | InvalidTenantId | TenantNotFound>> {
  const savedTenantId = await this.connectors.getConnector(provider).verifyState(key);

  if (!savedTenantId) {
    return Result.failure(new NotConnectionAttemptActive());
  }

  if (savedTenantId !== tenantId) {
    return Result.failure(new InvalidTenantId(tenantId));
  }

  const tenant = await this.repository.findByExternalId(
    TenantExternalId.fromString(savedTenantId),
  );

  if (!tenant) {
    return Result.failure(new TenantNotFound(tenantId));
  }

  tenant.connect(this.clock.now());

  await this.repository.save(tenant);

  return Result.success();
}
```

### Handling a `Result`

Use `match` to handle both outcomes cleanly (for example, mapping to HTTP controller responses), or `isFailure()` for early returns:

```typescript
import {
  DomainErrorControllerResponse,
  OkControllerResponse,
} from "@aegis/domain/controller";

const result = await connectTenant.connect(key, tenantId, provider);

return result.match(
  () => new OkControllerResponse(),
  (error) => new DomainErrorControllerResponse(error, 400),
);
```

### Transforming and capturing errors

```typescript
import { Result } from "@aegis/domain/result";

const parsed = Result.run<Record<string, unknown>, SyntaxError>(() =>
  JSON.parse(rawPayload),
);

const keys = parsed.map((obj) => (obj ? Object.keys(obj) : [])).orElse([]);
```
