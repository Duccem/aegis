import { DrizzleRepository } from "@aegis/db/drizzle-repository";
import type { TenantRepository } from "../domain/tenant-repository";
import {
  TenantExternalId,
  TenantMapper,
  TenantOrganizationId,
  type Tenant,
  type TenantPrimitives,
} from "../domain/tenant";
import { mailTenants } from "@aegis/db/schema/mail-tenants";

export class DrizzleTenantRepository
  extends DrizzleRepository
  implements TenantRepository
{
  async save(tenant: Tenant): Promise<void> {
    const { mailboxes: _, ...data } = TenantMapper.toPrimitives(tenant);

    await this.database
      .insert(mailTenants)
      .values(data)
      .onConflictDoUpdate({
        target: [mailTenants.id],
        set: {
          connectedAt: data.connectedAt,
          connectedByUserId: data.connectedByUserId,
          disconnectedAt: data.disconnectedAt,
          displayName: data.displayName,
          externalTenantId: data.externalTenantId,
          lastError: data.lastError,
          lastErrorAt: data.lastErrorAt,
          primaryDomain: data.primaryDomain,
          provider: data.provider,
          settings: data.settings,
          status: data.status,
          verifiedDomains: data.verifiedDomains,
        },
      });
  }

  async findByExternalId(externalId: TenantExternalId): Promise<Tenant | null> {
    const data = await this.database.query.mailTenants.findFirst({
      where: {
        externalTenantId: externalId.value,
      },
      with: {
        mailboxes: true,
      },
    });

    if (!data) {
      return null;
    }

    return TenantMapper.fromPrimitives(data as unknown as TenantPrimitives);
  }

  async listByOrganization(orgId: TenantOrganizationId): Promise<Tenant[]> {
    const data = await this.database.query.mailTenants.findMany({
      where: { organizationId: orgId.value },
    });

    return data.map((tenant) =>
      TenantMapper.fromPrimitives(tenant as unknown as TenantPrimitives),
    );
  }
}

