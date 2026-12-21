import { Result } from "@aegis/domain/result";
import type { RegisteredConnectors } from "../../domain/provider-connector";
import type { TenantRepository } from "../../domain/tenant-repository";
import type { Clock } from "@aegis/domain/helpers";
import {
  TenantConnectedAt,
  TenantExternalId,
  type MailProviders,
} from "../../domain/tenant";
import {
  InvalidTenantId,
  NotConnectionAttemptActive,
  TenantNotFound,
} from "../../domain/errors";

export class ConnectTenant {
  constructor(
    private readonly repository: TenantRepository,
    private readonly connectors: RegisteredConnectors,
    private readonly clock: Clock,
  ) {}

  async connect(
    key: string,
    tenantId: string,
    provider: MailProviders,
  ): Promise<
    Result<void, NotConnectionAttemptActive | InvalidTenantId | TenantNotFound>
  > {
    const savedTenantId = await this.connectors
      .getConnector(provider)
      .verifyState(key);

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

    tenant.connectedAt = TenantConnectedAt.fromDate(this.clock.now());

    await this.repository.save(tenant);

    return Result.success();
  }
}

