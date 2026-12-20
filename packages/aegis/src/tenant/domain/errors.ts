import { DomainError } from "@aegis/domain/error";

export class TenantAlreadyExists extends DomainError {
  constructor(tenantId: string) {
    super({ tenantId });
  }

  get message(): string {
    return `Tenant with id: ${this.params.tenantId} is already on the organization`;
  }
}

export class NotConnectionAttemptActive extends DomainError {
  constructor() {
    super();
  }

  get message(): string {
    return "Not connection attempt active with this key";
  }
}

export class InvalidTenantId extends DomainError {
  constructor(tenantId: string) {
    super({ tenantId });
  }

  get message(): string {
    return `Tenant id ${this.params.tenantId} not match with the stored key`;
  }
}

export class TenantNotFound extends DomainError {
  constructor(tenantId: string) {
    super({ tenantId });
  }

  get message(): string {
    return `Tenant with external id: ${this.params.tenantId} not found`;
  }
}

