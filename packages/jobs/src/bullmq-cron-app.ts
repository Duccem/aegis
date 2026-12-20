import {
  Queue,
  Worker,
  type Job,
  type JobsOptions,
  type RepeatOptions,
} from "bullmq";

export type CronHandler = (job: Job) => Promise<void>;

export interface CronRoute {
  name: string; // Ej: "billing:reconcile-invoices"
  schedulerId: string; // ID estable para upsertJobScheduler
  repeat: RepeatOptions; // Ej: { pattern: '0 3 * * *', tz: 'America/Caracas' }
  defaultData?: Record<string, unknown>;
  jobOpts?: JobsOptions;
  handler: CronHandler;
}

export interface CronOptions {
  data?: Record<string, unknown>;
  opts?: JobsOptions;
  schedulerId?: string;
}

export class CronRouter {
  private routes: CronRoute[] = [];

  cron(
    name: string,
    repeat: RepeatOptions,
    handler: CronHandler,
    options?: CronOptions,
  ): this {
    this.routes.push({
      name,
      schedulerId: options?.schedulerId ?? name,
      repeat,
      defaultData: options?.data,
      jobOpts: options?.opts,
      handler,
    });
    return this;
  }

  mount(prefix: string, child: CronRouter): this {
    const cleanPrefix = prefix.replace(/^:+|:+$/g, "");

    for (const route of child.routes) {
      this.routes.push({
        ...route,
        name: `${cleanPrefix}:${route.name}`,
        schedulerId: `${cleanPrefix}:${route.schedulerId}`,
      });
    }
    return this;
  }

  getRoutes(): CronRoute[] {
    return [...this.routes];
  }
}

export class CronApp {
  private root = new CronRouter();

  constructor(
    private readonly queue: Queue,
    private readonly connection: Queue["opts"]["connection"],
  ) {}

  mount(prefix: string, router: CronRouter): this {
    this.root.mount(prefix, router);
    return this;
  }

  cron(
    name: string,
    repeat: RepeatOptions,
    handler: CronHandler,
    options?: CronOptions,
  ): this {
    this.root.cron(name, repeat, handler, options);
    return this;
  }

  async registerSchedules(): Promise<void> {
    for (const route of this.root.getRoutes()) {
      await this.queue.upsertJobScheduler(route.schedulerId, route.repeat, {
        name: route.name,
        data: route.defaultData ?? {},
        opts: {
          removeOnComplete: 100,
          removeOnFail: 500,
          ...route.jobOpts,
        },
      });
    }
  }

  startWorker(concurrency = 5): Worker {
    const handlers = new Map<string, CronHandler>(
      this.root.getRoutes().map((r) => [r.name, r.handler]),
    );

    return new Worker(
      this.queue.name,
      async (job) => {
        const handler = handlers.get(job.name);
        if (!handler) {
          throw new Error(`No hay handler registrado para: ${job.name}`);
        }
        await handler(job);
      },
      { connection: this.connection, concurrency },
    );
  }
}

