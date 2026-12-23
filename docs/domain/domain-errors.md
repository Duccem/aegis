# Domain Errors

The domain errors represent expected errors that could occur inside the life cycle of the application, most typical use cases have paths were we can control the not perfect scenario, their are not exceptions, are expected scenarios that we can handle and give them semantic.

## Example

```typescript
// src/tenant/domain/errors.ts
export class TenantAlreadyExists extends DomainError {
  constructor(tenantId: string) {
    super({ tenantId });
  }

  get message(): string {
    return `Tenant with id: ${this.params.tenantId} is already on the organization`;
  }
}
```

