import type { Clock, UUID } from "@aegis/domain/helpers";
import type { ProviderSubscriberRegistry } from "../domain/provider-subscriber";
import type { SubscriptionRepository } from "../domain/subscription-repository";
import type { TenantRepository } from "../../tenant/domain/tenant-repository";
import { MailboxId } from "../../tenant/domain/mailbox";
import { Result } from "@aegis/domain/result";
import type { MailProviders } from "../../tenant/domain/tenant";
import { Subscription } from "../domain/subscription";
import type { DomainEventBus } from "@aegis/domain/event";

export class CreateSubscription {
  constructor(
    private readonly repository: SubscriptionRepository,
    private readonly mailboxRepository: TenantRepository,
    private readonly subscribers: ProviderSubscriberRegistry,
    private readonly bus: DomainEventBus,
    private readonly uuid: UUID,
    private readonly clock: Clock,
  ) {}

  async subscribe(mailboxId: string, provider: MailProviders): Promise<Result<void, Error>> {
    const mailbox = await this.mailboxRepository.findMailbox(MailboxId.fromString(mailboxId));

    if (!mailbox) {
      return Result.failure(new Error("Mailbox not found"));
    }

    const tenant = await this.mailboxRepository.find(mailbox.id);

    if (!tenant) {
      return Result.failure(new Error("Tenant not found"));
    }

    const sub = await this.subscribers
      .getSubscriber(provider)
      ?.subscribe(tenant.externalTenantId.value, mailbox);

    if (!sub) {
      return Result.failure(new Error("Subscription could not be created"));
    }

    const subscription = Subscription.create(
      this.uuid.generate(),
      tenant.id.value,
      mailbox.id.value,
      sub.externalId,
      "",
      sub.state,
      sub.expireAt,
      this.clock.now(),
    );

    await this.repository.save(subscription);
    await this.bus.publish(subscription.pull());

    return Result.success();
  }
}

