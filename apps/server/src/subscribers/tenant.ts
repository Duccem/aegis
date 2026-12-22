import { container } from "@/config/services";
import { IdentifyMailboxes } from "@aegis/aegis/tenant/application/use-cases/identify-mailboxes";
import { TenantConnectedEvent } from "@aegis/aegis/tenant/domain/tenant-connected-event";
import { EventRouter } from "@aegis/jobs/bullmq-event-app";

export const tenantSubscriberRouter = new EventRouter();

tenantSubscriberRouter.on(
  TenantConnectedEvent.EVENT_NAME,
  TenantConnectedEvent,
  async (event: TenantConnectedEvent) => {
    const identifyMailboxes = container.getContainer().get(IdentifyMailboxes);

    await identifyMailboxes.identify(event.toPrimitives().externalTenantId);
  },
  {
    name: "list_mailboxes",
    opts: { attempts: 4 },
  },
);

