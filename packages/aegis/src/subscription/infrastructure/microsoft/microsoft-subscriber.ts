import crypto from "node:crypto";
import type { ProviderSubscriber, SubscriberResponse } from "../../domain/provider-subscriber";
import type { MicrosoftProviderClient } from "../../../shared/infrastructure/microsoft/microsoft-provider-client";
import type { Mailbox } from "../../../tenant/domain/mailbox";

const SUBSCRIPTION_TTL_MS = 3 * 24 * 60 * 60 * 1000;

export class MicrosoftSubscriber implements ProviderSubscriber {
  constructor(private readonly client: MicrosoftProviderClient) {}
  async subscribe(tenantId: string, mailbox: Mailbox): Promise<SubscriberResponse> {
    const clientState = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SUBSCRIPTION_TTL_MS);
    const subscription: any = await this.client.graph(tenantId, "/subscriptions", {
      method: "POST",
      body: JSON.stringify({
        changeType: "created",
        resource: `users/${mailbox.externalUserId.value}/messages`,
        notificationUrl: `${process.env.PUBLIC_URL}/webhooks/graph/notifications`,
        lifecycleNotificationUrl: `${process.env.PUBLIC_URL}/webhooks/graph/lifecycle`,
        expirationDateTime: expiresAt.toISOString(),
        clientState,
      }),
    });

    return {
      expireAt: new Date(subscription.expirationDateTime),
      state: clientState,
      externalId: subscription.id,
    };
  }
}

