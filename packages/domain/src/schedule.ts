export type CronSchedule =
  | { pattern: string; timezone?: string } // "0 3 * * *"
  | { everyMs: number }; // cada N ms

export type CronJobOptions = {
  attempts?: number;
  backoffMs?: number;
  timeoutMs?: number;
  allowOverlap?: boolean;
};

export interface CronJobContext {
  executionId: string;
  scheduledAt: Date;
  attempt: number;
  signal: AbortSignal;
}

export abstract class CronJob {
  abstract name(): string;
  abstract schedule(): CronSchedule;
  abstract run(context: CronJobContext): Promise<void>;

  options(): CronJobOptions {
    return {};
  }
}

export abstract class CronScheduler {
  abstract start(jobs: CronJob[]): Promise<void>;
  abstract trigger(name: string): Promise<void>;
  abstract stop(): Promise<void>;
}

export class CronJobTimeoutError extends Error {
  constructor(name: string, ms: number) {
    super(`El cron "${name}" superó el timeout de ${ms} ms`);
  }
}

