import { Result } from "@aegis/domain/result";
import type { ProviderConnectorRegistry } from "../../domain/provider-connector";
import type { TenantRepository } from "../../domain/tenant-repository";
import type { Clock } from "@aegis/domain/helpers";
import { TenantExternalId, type MailProviders } from "../../domain/tenant";
import { InvalidTenantId, NotConnectionAttemptActive, TenantNotFound } from "../../domain/errors";

export class ConnectTenant {
  constructor(
    private readonly repository: TenantRepository,
    private readonly connectors: ProviderConnectorRegistry,
    private readonly clock: Clock,
  ) {}

  async connect(
    key: string,
    tenantId: string,
    provider: MailProviders,
  ): Promise<Result<void, NotConnectionAttemptActive | InvalidTenantId | TenantNotFound>> {
    const savedTenantId = await this.connectors.getConnector(provider).verifyState(key);

    if (!savedTenantId) {
      return Result.failure(new NotConnectionAttemptActive());
    }

    if (savedTenantId !== tenantId) {
      return Result.failure(new InvalidTenantId(tenantId));
    }

    const tenant = await this.repository.findByExternalId(
      TenantExternalId.fromString(savedTenantId),
    );

    if (!tenant) {
      return Result.failure(new TenantNotFound(tenantId));
    }

    tenant.connect(this.clock.now());

    await this.repository.save(tenant);

    return Result.success();
  }
}

