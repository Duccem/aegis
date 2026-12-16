import type { Collection, Repository } from "@aegis/domain/repository";
import type { Tenant, TenantExternalId, TenantOrganizationId } from "./tenant";
import type { Criteria, Pagination } from "@aegis/domain/criteria";

export interface TenantRepository extends Repository {
  save(tenant: Tenant): Promise<void>;
  listByOrganization(
    orgId: TenantOrganizationId,
    pag: Pagination,
  ): Promise<Collection<Tenant>>;
  findByExternalId(
    externalId: TenantExternalId,
    mailboxesCriteria?: Criteria,
  ): Promise<Tenant | null>;
}

