import type { Repository } from "@aegis/domain/repository";
import type { Tenant, TenantExternalId, TenantOrganizationId } from "./tenant";

export interface TenantRepository extends Repository {
  save(tenant: Tenant): Promise<void>;
  listByOrganization(orgId: TenantOrganizationId): Promise<Tenant[]>;
  findByExternalId(externalId: TenantExternalId): Promise<Tenant | null>;
}

