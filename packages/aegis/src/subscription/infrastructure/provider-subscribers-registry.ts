import { MailProviders } from "../../tenant/domain/tenant";
import { ProviderSubscriberRegistry } from "../domain/provider-subscriber";
import type { MicrosoftSubscriber } from "./microsoft/microsoft-subscriber";

export class ProviderSubscribersRegistry extends ProviderSubscriberRegistry {
  constructor(microsoft: MicrosoftSubscriber) {
    super();
    this.subscribers.set(MailProviders.microsoft, microsoft);
  }
}

