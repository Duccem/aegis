import { Clock, UUID } from "@aegis/domain/helpers";
import { container, db, redis } from "./services";
import { SystemClock } from "@aegis/aegis/shared/infrastructure/system-clock";
import { V7UUID } from "@aegis/aegis/shared/infrastructure/v7-uuid";
import { RegisterTenant } from "@aegis/aegis/tenant/application/use-cases/register-tenant";
import { TenantRepository } from "@aegis/aegis/tenant/domain/tenant-repository";
import { DrizzleTenantRepository } from "@aegis/aegis/tenant/infrastructure/drizzle-tenant-repository";
import {
  ProviderClient,
  ProviderConnectorRegistry,
} from "@aegis/aegis/tenant/domain/provider-connector";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import Redis from "ioredis";
import { MicrosoftConnector } from "@aegis/aegis/tenant/infrastructure/microsoft/microsoft-connector";
import { ConnectTenant } from "@aegis/aegis/tenant/application/use-cases/connect-tenant";
import {
  MicrosoftCredentials,
  MicrosoftProviderClient,
} from "@aegis/aegis/shared/infrastructure/microsoft/microsoft-provider-client";
import { IdentifyMailboxes } from "@aegis/aegis/tenant/application/use-cases/identify-mailboxes";
import { DomainEventBus } from "@aegis/domain/event";
import { ENV } from "@/env";
import { ProviderConnectorsRegistry } from "@aegis/aegis/tenant/infrastructure/provider-connectors-registry";
import { MicrosoftSubscriber } from "@aegis/aegis/subscription/infrastructure/microsoft/microsoft-subscriber";
import { ProviderSubscriberRegistry } from "@aegis/aegis/subscription/domain/provider-subscriber";
import { ProviderSubscribersRegistry } from "@aegis/aegis/subscription/infrastructure/provider-subscribers-registry";
import { SubscriptionRepository } from "@aegis/aegis/subscription/domain/subscription-repository";
import { DrizzleSubscriptionRepository } from "@aegis/aegis/subscription/infrastructure/drizzle-subscription-repository";
import { CreateSubscription } from "@aegis/aegis/subscription/application/create-subscription";

export const initializeContainer = () => {
  container.registerInstance(Clock, new SystemClock());
  container.registerInstance(UUID, new V7UUID());
  container.registerInstance(NodePgDatabase, db);
  container.registerInstance(Redis, redis);
  container.registerInstance(MicrosoftCredentials, new MicrosoftCredentials(ENV));
};

export const registerPorts = () => {
  container
    .getBuilder()
    .registerAndUse(MicrosoftProviderClient)
    .withDependencies([MicrosoftCredentials]);
  container
    .getBuilder()
    .registerAndUse(MicrosoftConnector)
    .withDependencies([Redis, MicrosoftCredentials]);
  container
    .getBuilder()
    .registerAndUse(MicrosoftSubscriber)
    .withDependencies([MicrosoftProviderClient]);
  container
    .getBuilder()
    .register(ProviderConnectorRegistry)
    .use(ProviderConnectorsRegistry)
    .withDependencies([MicrosoftConnector]);
  container
    .getBuilder()
    .register(ProviderSubscriberRegistry)
    .use(ProviderSubscribersRegistry)
    .withDependencies([MicrosoftSubscriber]);
  container
    .getBuilder()
    .register(TenantRepository)
    .use(DrizzleTenantRepository)
    .withDependencies([NodePgDatabase]);
  container
    .getBuilder()
    .register(SubscriptionRepository)
    .use(DrizzleSubscriptionRepository)
    .withDependencies([NodePgDatabase]);
};

export const registerUseCases = () => {
  container.registerUseCase(RegisterTenant, [
    TenantRepository,
    ProviderConnectorRegistry,
    UUID,
    Clock,
  ]);
  container.registerUseCase(ConnectTenant, [TenantRepository, ProviderConnectorRegistry, Clock]);
  container.registerUseCase(IdentifyMailboxes, [
    TenantRepository,
    DomainEventBus,
    ProviderClient,
    UUID,
    Clock,
  ]);
  container.registerUseCase(CreateSubscription, [
    SubscriptionRepository,
    TenantRepository,
    ProviderSubscriberRegistry,
    DomainEventBus,
    UUID,
    Clock,
  ]);
};

