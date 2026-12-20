import { Clock, UUID } from "@aegis/domain/helpers";
import { container } from "./services";
import { SystemClock } from "@aegis/aegis/shared/infrastructure/system-clock";
import { V7UUID } from "@aegis/aegis/shared/infrastructure/v7-uuid";
import { RegisterTenant } from "@aegis/aegis/tenant/application/use-cases/register-tenant";

export const initializeContainer = () => {
  container.initialize([
    {
      identifier: Clock,
      instanceable: new SystemClock(),
    },
    {
      identifier: UUID,
      instanceable: new V7UUID(),
    },
  ]);
};

export const registerPorts = () => {
  container.registerAdapter([]);
};

export const registerUseCases = () => {
  container.registerUseCase(RegisterTenant);
};
