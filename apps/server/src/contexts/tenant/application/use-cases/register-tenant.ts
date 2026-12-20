import { Result } from "@aegis/domain/result";
import type { RegisteredConnectors } from "../../domain/provider-connector";
import type { TenantRepository } from "../../domain/tenant-repository";
import { MailProviders, Tenant, TenantExternalId } from "../../domain/tenant";
import { Clock, UUID } from "@aegis/domain/helpers";
import { TenantAlreadyExists } from "../../domain/errors";

export class RegisterTenant {
  constructor(
    private readonly repository: TenantRepository,
    private readonly connectors: RegisteredConnectors,
    private readonly uuid: UUID,
    private readonly clock: Clock,
    private readonly provider: MailProviders,
  ) {}

  async register(
    tenantId: string,
    organizationId: string,
    userId: string,
    displayName: string,
    primaryDomain: string,
    verifiedDomains: string[],
  ): Promise<Result<string, TenantAlreadyExists>> {
    const existing = await this.repository.findByExternalId(
      TenantExternalId.fromString(tenantId),
    );

    if (existing) {
      return Result.failure(new TenantAlreadyExists(tenantId));
    }

    const url = await this.connectors[this.provider].connect(
      organizationId,
      tenantId,
    );

    const tenant = Tenant.create(
      this.uuid.generate(),
      organizationId,
      this.provider,
      tenantId,
      displayName,
      primaryDomain,
      verifiedDomains,
      userId,
      this.clock.now(),
    );

    await this.repository.save(tenant);

    return Result.success(url);
  }
}

