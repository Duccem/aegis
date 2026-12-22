import type { MailProviders } from "./tenant";

export abstract class ProviderConnector {
  abstract connect(organizationId: string, tenantId: string): Promise<string>;
  abstract verifyState(key: string): Promise<string | null>;
}

export class RegisteredConnectors {
  constructor(private readonly connectors: Record<MailProviders, ProviderConnector | undefined>) {}

  getConnector(provider: MailProviders): ProviderConnector {
    const connector = this.connectors[provider];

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

