import type { MailProviders } from "./tenant";

export abstract class ProviderConnector {
  abstract connect(organizationId: string, tenantId: string): Promise<string>;
  abstract verifyState(key: string): Promise<string | null>;
}

export abstract class ProviderConnectorRegistry {
  protected connectors: Map<MailProviders, ProviderConnector> = new Map<
    MailProviders,
    ProviderConnector
  >();

  getConnector(provider: MailProviders): ProviderConnector {
    const connector = this.connectors.get(provider);

    if (!connector) {
      throw new Error("Not connector for that provider");
    }

    return connector;
  }
}

export type MailboxResponse = {
  id: string;
  mail: string;
  displayName: string;
  jobTitle: string;
  department: string;
};

export abstract class ProviderClient {
  abstract listMailboxes(tenantId: string): Promise<MailboxResponse[]>;
}

