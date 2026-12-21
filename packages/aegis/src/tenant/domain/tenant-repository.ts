import { type Collection, Repository } from "@aegis/domain/repository";
import type { Tenant, TenantExternalId, TenantOrganizationId } from "./tenant";
import type { Criteria, Pagination } from "@aegis/domain/criteria";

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
}

