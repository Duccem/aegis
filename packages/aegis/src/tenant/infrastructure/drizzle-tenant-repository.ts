import { DrizzleRepository } from "@aegis/db/drizzle-repository";
import type { TenantRepository } from "../domain/tenant-repository";
import {
  Tenant,
  TenantExternalId,
  TenantId,
  TenantMapper,
  TenantOrganizationId,
  type TenantPrimitives,
} from "../domain/tenant";
import { mailboxes, mailTenants } from "@aegis/db/schema/mail-tenants";
import type { AttributeToColumnMap, Criteria, Pagination } from "@aegis/domain/criteria";
import type { Collection } from "@aegis/domain/repository";
import { count, eq } from "drizzle-orm";
import { DrizzleCriteriaConverter } from "@aegis/db/drizzle-criteria-converter";
import type { Properties } from "@aegis/domain/types";
import {
  type MailboxId,
  type Mailbox,
  MailboxMapper,
  type MailboxPrimitives,
} from "../domain/mailbox";

export class DrizzleTenantRepository extends DrizzleRepository implements TenantRepository {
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

  async find(id: TenantId): Promise<Tenant | null> {
    const res = await this.database.query.mailTenants.findFirst({ where: { id: id.value } });

    if (!res) return null;

    return TenantMapper.fromPrimitives(res as unknown as TenantPrimitives);
  }

  async findMailbox(mailboxId: MailboxId): Promise<Mailbox | null> {
    const res = await this.database.query.mailboxes.findFirst({ where: { id: mailboxId.value } });

    if (!res) return null;

    return MailboxMapper.fromPrimitives(res as unknown as MailboxPrimitives);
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

  getColumn(attribute: string): string | undefined {
    return DrizzleTenantCriteriaConverter.columnMap[attribute as keyof Properties<Tenant>];
  }

  getColumns(): string[] {
    return Object.values(DrizzleTenantCriteriaConverter.columnMap);
  }
}

