import crypto from "node:crypto";
import { ProviderConnector } from "../../domain/provider-connector";
import type Redis from "ioredis";
import type { MicrosoftCredentials } from "../../../shared/infrastructure/microsoft/microsoft-provider-client";

export type MicrosoftConnectionOptions = {
  client_id: string;
  consent_redirect: string;
};

export class MicrosoftConnector implements ProviderConnector {
  constructor(
    private readonly redis: Redis,
    private readonly credentials: MicrosoftCredentials,
  ) {}
  async connect(organizationId: string, tenantId: string): Promise<string> {
    const key = crypto.randomBytes(32).toString("hex");
    await this.saveState(key, {
      orgId: organizationId,
      userTid: tenantId,
    });

    const url = new URL("https://login.microsoftonline.com/organizations/v2.0/adminconsent");
    url.searchParams.set("client_id", this.credentials.client_id);
    url.searchParams.set("scope", "https://graph.microsoft.com/.default");
    url.searchParams.set("redirect_uri", this.credentials.consent_url);
    url.searchParams.set("state", key);

    return url.toString();
  }

  async verifyState(key: string): Promise<string | null> {
    const data = await this.getState(key);

    if (!data) {
      return null;
    }

    return data.userTid;
  }

  async saveState(key: string, data: any) {
    await this.redis.setex(key, 300, JSON.stringify(data));
  }

  async getState(key: string) {
    const entry = await this.redis.getdel(key);

    if (!entry) return null;

    return JSON.parse(entry);
  }
}

