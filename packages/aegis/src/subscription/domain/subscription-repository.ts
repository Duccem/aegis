import { Repository, type Collection } from "@aegis/domain/repository";
import type { Subscription } from "./subscription";
import type { TenantId } from "../../tenant/domain/tenant";
import type { Criteria } from "@aegis/domain/criteria";
import type { MailboxId } from "../../tenant/domain/mailbox";

export abstract class SubscriptionRepository extends Repository {
  abstract save(subscription: Subscription): Promise<void>;
  abstract listByTenant(tenantId: TenantId, criteria: Criteria): Promise<Collection<Subscription>>;
  abstract getForMailbox(mailboxId: MailboxId): Promise<Subscription | null>;
}

