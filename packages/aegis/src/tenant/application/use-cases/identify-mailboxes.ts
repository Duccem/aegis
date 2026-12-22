import type { DomainEventBus } from "@aegis/domain/event";
import type { ProviderClient } from "../../domain/provider-connector";
import type { TenantRepository } from "../../domain/tenant-repository";
import { MailboxStatuses } from "../../domain/mailbox";
import type { Clock, UUID } from "@aegis/domain/helpers";
import { TenantExternalId } from "../../domain/tenant";
import { Result } from "@aegis/domain/result";
import { TenantNotFound } from "../../domain/errors";

export class IdentifyMailboxes {
  constructor(
    private readonly repository: TenantRepository,
    private readonly bus: DomainEventBus,
    private readonly providerClient: ProviderClient,
    private readonly uuid: UUID,
    private readonly clock: Clock,
  ) {}

  async identify(tenantId: string) {
    const mailboxes = await this.providerClient.listMailboxes(tenantId);
    const tenant = await this.repository.findByExternalId(TenantExternalId.fromString(tenantId));

    if (!tenant) {
      return Result.failure(new TenantNotFound(tenantId));
    }

    for (const mailbox of mailboxes) {
      tenant.addMailbox(
        this.uuid.generate(),
        mailbox.id,
        mailbox.mail,
        mailbox.displayName,
        mailbox.jobTitle,
        mailbox.department,
        MailboxStatuses.active,
        this.clock.now(),
      );
    }

    await this.repository.save(tenant);
    await this.bus.publish(tenant.pull());
  }
}

