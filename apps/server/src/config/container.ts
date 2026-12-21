import { Clock, UUID } from "@aegis/domain/helpers";
import { container, db, redis } from "./services";
import { SystemClock } from "@aegis/aegis/shared/infrastructure/system-clock";
import { V7UUID } from "@aegis/aegis/shared/infrastructure/v7-uuid";
import { RegisterTenant } from "@aegis/aegis/tenant/application/use-cases/register-tenant";
import { TenantRepository } from "@aegis/aegis/tenant/domain/tenant-repository";
import { DrizzleTenantRepository } from "@aegis/aegis/tenant/infrastructure/drizzle-tenant-repository";
import { RegisteredConnectors } from "@aegis/aegis/tenant/domain/provider-connector";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import Redis from "ioredis";
import { MicrosoftConnector } from "@aegis/aegis/tenant/infrastructure/microsoft-connector";
import { ConnectTenant } from "@aegis/aegis/tenant/application/use-cases/connect-tenant";

export const initializeContainer = () => {
  container.registerInstance(Clock, new SystemClock());
  container.registerInstance(UUID, new V7UUID());
  container.registerInstance(NodePgDatabase, db);
  container.registerInstance(Redis, redis);
};

export const registerPorts = () => {
  container.getBuilder().register(TenantRepository).use(DrizzleTenantRepository);
  container.registerInstance(
    RegisteredConnectors,
    new RegisteredConnectors({
      microsoft: new MicrosoftConnector(redis, {
        client_id: "",
        consent_redirect: "",
      }),
      google: undefined,
    }),
  );
};

export const registerUseCases = () => {
  container.registerUseCase(RegisterTenant, [TenantRepository, RegisteredConnectors, UUID, Clock]);
  container.registerUseCase(ConnectTenant, [TenantRepository, RegisteredConnectors, Clock]);
};

