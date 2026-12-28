import type { Mailbox } from "../../tenant/domain/mailbox";
import type { MailProviders } from "../../tenant/domain/tenant";

export type SubscriberResponse = {
  state: string;
  expireAt: Date;
  externalId: string;
};

export abstract class ProviderSubscriberRegistry {
  protected subscribers: Map<MailProviders, ProviderSubscriber> = new Map();

  getSubscriber(provider: MailProviders): ProviderSubscriber | null {
    return this.subscribers.get(provider) ?? null;
  }
}
export abstract class ProviderSubscriber {
  abstract subscribe(tenantId: string, mailbox: Mailbox): Promise<SubscriberResponse>;
}

