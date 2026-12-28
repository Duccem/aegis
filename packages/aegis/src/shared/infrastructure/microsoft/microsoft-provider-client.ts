import { ConfidentialClientApplication } from "@azure/msal-node";
import { ProviderClient, type MailboxResponse } from "../../domain/provider-client";

export type MicrosoftClientOptions = {
  MICROSOFT_CLIENT_ID: string;
  MICROSOFT_CLIENT_SECRET: string;
  MICROSOFT_CONSENT_URL: string;
};

export type MicrosoftUsersResponse = {
  value: MailboxResponse[];
};

export class MicrosoftProviderClient extends ProviderClient {
  private clients = new Map<string, ConfidentialClientApplication>();

  constructor(private readonly credentials: MicrosoftCredentials) {
    super();
  }

  private getClient(tenantId: string) {
    let client = this.clients.get(tenantId);

    if (!client) {
      client = new ConfidentialClientApplication({
        auth: {
          clientId: this.credentials.client_id,
          clientSecret: this.credentials.client_secret,
          authority: `https://login.microsoftonline.com/${tenantId}`,
        },
      });

      this.clients.set(tenantId, client);
    }
    return client;
  }

  private async getAppToken(tenantId: string) {
    const result = await this.getClient(tenantId).acquireTokenByClientCredential({
      scopes: ["https://graph.microsoft.com/.default"],
    });

    if (!result?.accessToken) throw new Error(`No token for tenant ${tenantId}`);
    return result.accessToken;
  }

  async graph<T>(tenantId: string, path: string, init?: RequestInit): Promise<T> {
    const token = await this.getAppToken(tenantId);
    const res = await fetch(`https://graph.microsoft.com/v1.0${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });

    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("Retry-After") ?? 10);
      throw new Error(`Rate limit error ${retryAfter}`); // tu worker de BullMQ lo reprograma
    }

    if (!res.ok) throw new Error(`Graph ${res.status}: ${await res.text()}`);
    return res.json() as Promise<T>;
  }

  async listMailboxes(tenantId: string): Promise<MailboxResponse[]> {
    const res = await this.graph<MicrosoftUsersResponse>(
      tenantId,
      "/users?$select=id,mail,displayName,jobTitle,department",
    );
    return res.value;
  }
}

export class MicrosoftCredentials {
  constructor(private readonly credentials: MicrosoftClientOptions) {}

  get client_id(): string {
    return this.credentials.MICROSOFT_CLIENT_ID;
  }

  get client_secret(): string {
    return this.credentials.MICROSOFT_CLIENT_SECRET;
  }

  get consent_url(): string {
    return this.credentials.MICROSOFT_CONSENT_URL;
  }
}

