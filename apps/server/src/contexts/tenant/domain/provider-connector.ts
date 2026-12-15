export abstract class ProviderConnector {
  abstract connect(organizationId: string, tenantId: string): Promise<string>;
  abstract verifyState(key: string): Promise<string | null>;
}

