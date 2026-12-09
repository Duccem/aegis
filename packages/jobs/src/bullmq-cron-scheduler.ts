import {
  CronJob,
  CronJobTimeoutError,
  CronScheduler,
  type CronJobOptions,
  type CronSchedule,
} from "@aegis/domain/schedule";
import {
  Queue,
  Worker,
  type Job,
  type JobsOptions,
  type RepeatOptions,
} from "bullmq";
import type { Redis } from "ioredis";

const DEFAULT_OPTIONS: Required<Omit<CronJobOptions, "timeoutMs">> & {
  timeoutMs?: number;
} = {
  attempts: 1,
  backoffMs: 5_000,
  allowOverlap: false,
};

export class BullMQCronScheduler extends CronScheduler {
  private readonly queues = new Map<string, Queue>();
  private readonly workers: Worker[] = [];
  private readonly running = new Set<AbortController>();

  constructor(
    private readonly redis: Redis, // ioredis con maxRetriesPerRequest: null
    private readonly prefix = "cron",
    private readonly registryKey = "cron:registry",
  ) {
    super();
  }

  async start(jobs: CronJob[]): Promise<void> {
    const names = jobs.map((j) => j.name());
    const duplicated = names.filter((n, i) => names.indexOf(n) !== i);
    if (duplicated.length)
      throw new Error(`Crons duplicados: ${duplicated.join(", ")}`);

    await this.retireOrphans(new Set(names));
    for (const job of jobs) await this.register(job);
  }

  async trigger(name: string): Promise<void> {
    const queue = this.queues.get(name);
    if (!queue) throw new Error(`Cron "${name}" no registrado`);
    await queue.add(name, {}, { jobId: `manual-${Date.now()}` });
  }

  async stop(): Promise<void> {
    for (const controller of this.running)
      controller.abort(new Error("shutdown"));
    await Promise.all(this.workers.map((w) => w.close()));
    await Promise.all([...this.queues.values()].map((q) => q.close()));
  }

  private async register(cron: CronJob): Promise<void> {
    const name = cron.name();
    const options = { ...DEFAULT_OPTIONS, ...cron.options() };
    const queue = this.queue(name);

    if (!options.allowOverlap) await queue.setGlobalConcurrency(1);

    const jobOptions: JobsOptions = {
      attempts: options.attempts,
      backoff: { type: "exponential", delay: options.backoffMs },
      removeOnComplete: { age: 7 * 24 * 3_600, count: 200 },
      removeOnFail: { age: 30 * 24 * 3_600 },
    };

    await queue.upsertJobScheduler(
      name,
      this.toRepeatOptions(cron.schedule()),
      {
        name,
        opts: jobOptions,
      },
    );

    const worker = new Worker(
      queue.name,
      (job) => this.execute(cron, job, options),
      {
        connection: this.redis,
        concurrency: 1,
      },
    );

    worker.on("failed", (job, err) =>
      console.error(
        `[cron:${name}] ejecución ${job?.id} falló (intento ${job?.attemptsMade})`,
        err,
      ),
    );

    this.workers.push(worker);
    await this.redis.sadd(this.registryKey, name);
  }

  private async execute(
    cron: CronJob,
    job: Job,
    options: CronJobOptions,
  ): Promise<void> {
    const controller = new AbortController();
    this.running.add(controller);

    const timer = options.timeoutMs
      ? setTimeout(
          () =>
            controller.abort(
              new CronJobTimeoutError(cron.name(), options.timeoutMs!),
            ),
          options.timeoutMs,
        )
      : undefined;

    const aborted = new Promise<never>((_, reject) =>
      controller.signal.addEventListener(
        "abort",
        () => reject(controller.signal.reason),
        { once: true },
      ),
    );

    try {
      await Promise.race([
        cron.run({
          executionId: job.id!,
          scheduledAt: new Date(job.timestamp + (job.opts.delay ?? 0)),
          attempt: job.attemptsMade + 1,
          signal: controller.signal,
        }),
        aborted,
      ]);
    } finally {
      clearTimeout(timer);
      this.running.delete(controller);
    }
  }

  private async retireOrphans(current: Set<string>): Promise<void> {
    const registered = await this.redis.smembers(this.registryKey);
    for (const old of registered.filter((n) => !current.has(n))) {
      const queue = new Queue(this.queueName(old), { connection: this.redis });
      await queue.removeJobScheduler(old);
      await queue.close();
      await this.redis.srem(this.registryKey, old);
      console.warn(`[cron] scheduler huérfano eliminado: ${old}`);
    }
  }

  private toRepeatOptions(schedule: CronSchedule): RepeatOptions {
    return "pattern" in schedule
      ? { pattern: schedule.pattern, tz: schedule.timezone }
      : { every: schedule.everyMs };
  }

  private queue(name: string): Queue {
    let queue = this.queues.get(name);
    if (!queue) {
      queue = new Queue(this.queueName(name), { connection: this.redis });
      this.queues.set(name, queue);
    }
    return queue;
  }

  private queueName(name: string): string {
    return `${this.prefix}.${name}`;
  }
}

