import { ProviderConnectorRegistry } from "../domain/provider-connector";
import { MailProviders } from "../domain/tenant";
import type { MicrosoftConnector } from "./microsoft/microsoft-connector";

export class ProviderConnectorsRegistry extends ProviderConnectorRegistry {
  constructor(microsoft: MicrosoftConnector) {
    super();
    this.connectors.set(MailProviders.microsoft, microsoft);
  }
}

