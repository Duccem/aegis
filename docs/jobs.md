# Background jobs

This application use workers and queues to perform actions on schedule or under subscription of events.

## Configuration

The main framework used for perform this task its `bullmq` with a connection to a `redis` instance that allow dispatch events or schedule crons for later.

The package `/packages/jobs` have the implementation of handlers that allow use the Domain Driven Framework designed under the project in an way that its easy to register schedules or subscribers.

## Implementation

### Main set up

#### 1. First we need to set up our application to handle the events and schedule apps.

```typescript
const cronQueue = new Queue("cron-jobs", {
  connection: queueConnection,
});
const cronApp = new CronApp(cronQueue, queueConnection);
const eventQueue = new Queue<EventJobData>("domain-events", {
  connection: queueConnection,
});
const eventApp = new EventApp(eventQueue, queueConnection);
container.registerInstance(DomainEventBus, new BullMqEventBus(eventQueue, eventApp.root));
registerSchedules(cronApp);
registerSubscribers(eventApp);
```

#### 2. After that we can start to register crons and subscribers

```typescript
// src/schedules/tenant.ts
export const tenantScheduler = new CronRouter();

tenantScheduler.cron("renew-token", { pattern: "* 2 * * *" }, async (job) => {
  console.log(job.id);
});
```

```typescript
// src/subscribers/tenant.ts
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
```

```typescript
// src/subscribers/index.ts
export const registerSubscribers = (app: EventApp) => {
  app.mount("tenant", tenantSubscriberRouter);
};
```

```typescript
// src/schedules/index.ts
export const registerSchedules = (app: CronApp) => {
  app.mount("tenant", tenantScheduler);
};
```

