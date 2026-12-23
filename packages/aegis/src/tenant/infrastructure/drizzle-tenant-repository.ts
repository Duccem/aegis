import { DrizzleRepository } from "@aegis/db/drizzle-repository";
import type { TenantRepository } from "../domain/tenant-repository";
import {
  TenantExternalId,
  TenantMapper,
  TenantOrganizationId,
  type Tenant,
  type TenantPrimitives,
} from "../domain/tenant";
import { mailboxes, mailTenants } from "@aegis/db/schema/mail-tenants";
import type {
  AttributeToColumnMap,
  Criteria,
  Pagination,
  Projection,
} from "@aegis/domain/criteria";
import type { Collection } from "@aegis/domain/repository";
import { count, eq } from "drizzle-orm";
import type { Database } from "@aegis/db";
import { DrizzleCriteriaConverter } from "@aegis/db/drizzle-criteria-converter";
import type { Properties } from "@aegis/domain/types";

export class DrizzleTenantRepository extends DrizzleRepository implements TenantRepository {
  protected get database(): Database {
    if (!this.client) {
      throw new Error("No transaction client available");
    }
    return this.client as Database;
  }
  async save(tenant: Tenant): Promise<void> {
    const { mailboxes: tenantMailboxes, ...data } = TenantMapper.toPrimitives(tenant);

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

    if (tenantMailboxes) {
      const saveMailboxes = [];

      for (const mailbox of tenantMailboxes) {
        const saving = this.database
          .insert(mailboxes)
          .values(mailbox)
          .onConflictDoUpdate({
            target: [mailboxes.id],
            set: {
              status: mailbox.status,
              updatedAt: mailbox.updatedAt,
            },
          });
        saveMailboxes.push(saving);
      }

      await Promise.all(saveMailboxes);
    }
  }

  async findByExternalId(externalId: TenantExternalId, _: Criteria): Promise<Tenant | null> {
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

  async listByOrganization(
    orgId: TenantOrganizationId,
    pag: Pagination,
  ): Promise<Collection<Tenant>> {
    const pagination = pag.toObject();
    const [data, total] = await Promise.all([
      this.database.query.mailTenants.findMany({
        where: { organizationId: orgId.value },
        limit: pagination.limit,
        offset: pagination.offset,
      }),
      this.database
        .select({ count: count(mailTenants.id) })
        .from(mailTenants)
        .where(eq(mailTenants.organizationId, orgId.value)),
    ]);

    return {
      data: data.map((tenant) =>
        TenantMapper.fromPrimitives(tenant as unknown as TenantPrimitives),
      ),
      total: total.at(0)?.count ?? 0,
    };
  }
}

export class DrizzleTenantCriteriaConverter extends DrizzleCriteriaConverter {
  private static readonly columnMap: AttributeToColumnMap<Tenant> = {
    id: "id",
    connectedAt: "connectedAt",
    connectedByUserId: "connectedByUserId",
    createdAt: "createdAt",
    disconnectedAt: "disconnectedAt",
    displayName: "displayName",
    externalTenantId: "externalTenantId",
    lastError: "lastError",
    lastErrorAt: "lastErrorAt",
    organizationId: "organizationId",
    primaryDomain: "primaryDomain",
    provider: "provider",
    settings: "settings",
    status: "status",
    updatedAt: "updatedAt",
    verifiedDomains: "verifiedDomains",
  };

  toColumn(attribute: string): { [x: string]: boolean } {
    const column = DrizzleTenantCriteriaConverter.columnMap[attribute as keyof Properties<Tenant>];
    if (!column) {
      throw new Error("Not know attribute of this entity");
    }

    return { [column]: true };
  }

  toSelectColumns(projection: Projection<Tenant>) {
    const columns = {};
    if (projection.isEmpty()) {
      Object.values(DrizzleTenantCriteriaConverter.columnMap).forEach((field) => {
        Object.assign(columns, this.toColumn(field));
      });
    } else {
      projection.fields.forEach((field) => {
        Object.assign(columns, this.toColumn(field));
      });
    }
    return columns;
  }
}

