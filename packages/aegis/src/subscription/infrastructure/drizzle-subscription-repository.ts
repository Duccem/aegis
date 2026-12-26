import type { AttributeToColumnMap, Criteria } from "@aegis/domain/criteria";
import type { Collection } from "@aegis/domain/repository";
import type { MailboxId } from "../../tenant/domain/mailbox";
import type { TenantId } from "../../tenant/domain/tenant";
import {
  SubscriptionMapper,
  type Subscription,
  type SubscriptionPrimitives,
} from "../domain/subscription";
import { SubscriptionRepository } from "../domain/subscription-repository";
import { DrizzleRepository } from "@aegis/db/drizzle-repository";
import { providerSubscriptions } from "@aegis/db/schema/sync";
import { DrizzleCriteriaConverter } from "@aegis/db/drizzle-criteria-converter";
import type { Properties } from "@aegis/domain/types";
import { count, eq } from "drizzle-orm";

export class DrizzleSubscriptionRepository
  extends DrizzleRepository
  implements SubscriptionRepository
{
  private converter = new DrizzleSubscriptionCriteriaConverter();

  async save(subscription: Subscription): Promise<void> {
    const data = SubscriptionMapper.toPrimitives(subscription);

    await this.database.insert(providerSubscriptions).values(data);
  }

  async getForMailbox(mailboxId: MailboxId): Promise<Subscription | null> {
    const subscription = await this.database.query.providerSubscriptions.findFirst({
      where: {
        mailboxId: mailboxId.value,
      },
    });

    if (!subscription) return null;

    return SubscriptionMapper.fromPrimitives(subscription as unknown as SubscriptionPrimitives);
  }

  async listByTenant(tenantId: TenantId, criteria: Criteria): Promise<Collection<Subscription>> {
    const { limit, offset } = this.converter.toPagination(criteria);
    const order = this.converter.toOrder(criteria);
    const [subscriptions, total] = await Promise.all([
      this.database.query.providerSubscriptions.findMany({
        where: {
          tenantId: tenantId.value,
        },
        limit,
        offset,
        orderBy: order,
      }),
      this.database
        .select({ count: count(providerSubscriptions.id) })
        .from(providerSubscriptions)
        .where(eq(providerSubscriptions.tenantId, tenantId.value)),
    ]);

    return {
      data: subscriptions.map((s) =>
        SubscriptionMapper.fromPrimitives(s as unknown as SubscriptionPrimitives),
      ),
      total: total?.[0]?.count ?? 0,
    };
  }
}

export class DrizzleSubscriptionCriteriaConverter extends DrizzleCriteriaConverter {
  private static readonly columnMap: AttributeToColumnMap<Subscription> = {
    id: "id",
    clientStateHash: "clientStateHash",
    consecutiveFailures: "consecutiveFailures",
    createdAt: "createdAt",
    expiresAt: "expiresAt",
    externalSubscriptionId: "externalSubscriptionId",
    lastError: "lastError",
    lastNotificationAt: "lastNotificationAt",
    lastRenewedAt: "lastRenewedAt",
    mailboxId: "mailboxId",
    resource: "resource",
    status: "status",
    tenantId: "tenantId",
    updatedAt: "updatedAt",
  };
  getColumn(attribute: string): string | undefined {
    return DrizzleSubscriptionCriteriaConverter.columnMap[
      attribute as keyof Properties<Subscription>
    ];
  }

  getColumns(): string[] {
    return Object.values(DrizzleSubscriptionCriteriaConverter.columnMap);
  }
}

