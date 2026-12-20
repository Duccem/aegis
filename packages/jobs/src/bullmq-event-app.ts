import {
  DomainEventBus,
  type DomainEvent,
  type DomainEventClass,
  type DomainEventSubscriber,
  type SerializedDomainEvent,
} from "@aegis/domain/event";
import { Queue, Worker, type Job, type JobsOptions } from "bullmq";

export type EventHandler<T extends DomainEvent = DomainEvent> = (
  event: T,
) => Promise<void>;

export interface EventJobData {
  subscriberName: string;
  event: SerializedDomainEvent;
}

export interface EventRouteOptions {
  /** Nombre único del suscriptor (por defecto se arma con prefijo + eventName + índice) */
  name?: string;
  opts?: JobsOptions;
}

export interface EventRoute<T extends DomainEvent = DomainEvent> {
  eventName: string; // Ej: "billing:invoice.paid"
  subscriberName: string; // Ej: "billing:invoice.paid#0" o el que pases en options.name
  eventClass: DomainEventClass;
  handler: EventHandler<T>;
  opts?: JobsOptions;
}

/** Adaptador opcional por si ya tienes clases DomainEventSubscriber */
function fromSubscriberClass<T extends DomainEvent>(
  subscriber: DomainEventSubscriber<T>,
  eventClassByName: Map<string, DomainEventClass>,
): EventRoute<T>[] {
  return (subscriber.subscribedTo() as unknown as Array<{ name: string }>).map(
    (ref, idx) => {
      const eventClass = eventClassByName.get(ref.name);
      if (!eventClass) {
        throw new Error(`Falta eventClass para el evento: ${ref.name}`);
      }
      return {
        eventName: ref.name,
        subscriberName: `${subscriber.name()}:${ref.name}#${idx}`,
        eventClass,
        handler: (event: DomainEvent) => subscriber.handle(event as T),
      };
    },
  );
}

export class EventRouter {
  private routes: EventRoute<DomainEvent>[] = [];

  on<T extends DomainEvent>(
    eventName: string,
    eventClass: DomainEventClass,
    handler: EventHandler<T>,
    options?: EventRouteOptions,
  ): this {
    const idx = this.routes.filter((r) => r.eventName === eventName).length;
    this.routes.push({
      eventName,
      subscriberName: options?.name ?? `${eventName}#${idx}`,
      eventClass,
      handler: handler as EventHandler<DomainEvent>,
      opts: options?.opts,
    });
    return this;
  }

  /** Atajo si quieres montar una clase DomainEventSubscriber existente */
  subscriber<T extends DomainEvent>(
    sub: DomainEventSubscriber<T>,
    eventClassByName: Map<string, DomainEventClass>,
  ): this {
    this.routes.push(
      ...(fromSubscriberClass(
        sub,
        eventClassByName,
      ) as EventRoute<DomainEvent>[]),
    );
    return this;
  }

  mount(prefix: string, child: EventRouter): this {
    const cleanPrefix = prefix.replace(/^:+|:+$/g, "");

    for (const route of child.routes) {
      this.routes.push({
        ...route,
        eventName: `${cleanPrefix}:${route.eventName}`,
        subscriberName: `${cleanPrefix}:${route.subscriberName}`,
      });
    }
    return this;
  }

  getRoutes(): EventRoute<DomainEvent>[] {
    return [...this.routes];
  }
}

export class EventApp {
  public readonly root = new EventRouter();

  constructor(
    private readonly queue: Queue<EventJobData>,
    private readonly connection: Queue["opts"]["connection"],
  ) {}

  mount(prefix: string, router: EventRouter): this {
    this.root.mount(prefix, router);
    return this;
  }

  on<T extends DomainEvent>(
    eventName: string,
    eventClass: DomainEventClass,
    handler: EventHandler<T>,
    options?: EventRouteOptions,
  ): this {
    this.root.on(eventName, eventClass, handler, options);
    return this;
  }

  startWorker(concurrency = 10): Worker<EventJobData> {
    const routesByJobName = new Map<string, EventRoute<DomainEvent>>();
    for (const route of this.root.getRoutes()) {
      routesByJobName.set(`${route.eventName}::${route.subscriberName}`, route);
    }

    return new Worker<EventJobData>(
      this.queue.name,
      async (job: Job<EventJobData>) => {
        const route = routesByJobName.get(job.name);
        if (!route) {
          throw new Error(`No hay ruta registrada para: ${job.name}`);
        }

        const { eventId, occurredOn, attributes } = job.data.event;
        const domainEvent = route.eventClass.fromPrimitives(
          eventId,
          new Date(occurredOn),
          attributes,
        );
        await route.handler(domainEvent);
      },
      { connection: this.connection, concurrency },
    );
  }
}

export class BullMqEventBus extends DomainEventBus {
  private readonly routesByEvent = new Map<string, EventRoute<DomainEvent>[]>();

  constructor(
    private readonly queue: Queue<EventJobData>,
    router: EventRouter,
    private readonly defaultOpts: JobsOptions = {
      removeOnComplete: 500,
      removeOnFail: 1000,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    },
  ) {
    super();
    for (const route of router.getRoutes()) {
      const list = this.routesByEvent.get(route.eventName) ?? [];
      list.push(route);
      this.routesByEvent.set(route.eventName, list);
    }
  }

  async publish(events: DomainEvent[]): Promise<void> {
    const jobs = [];

    for (const event of events) {
      const routes = this.routesByEvent.get(event.name) ?? [];
      const payload: SerializedDomainEvent = {
        eventId: event.id,
        eventName: event.name,
        occurredOn: event.occurredOn.toISOString(),
        attributes: event.toPrimitives(),
      };

      for (const route of routes) {
        jobs.push({
          name: `${route.eventName}::${route.subscriberName}`,
          data: { subscriberName: route.subscriberName, event: payload },
          opts: {
            ...this.defaultOpts,
            ...route.opts,
            jobId: `${event.id}__${route.subscriberName}`,
          },
        });
      }
    }

    if (jobs.length > 0) {
      await this.queue.addBulk(jobs);
    }
  }
}

