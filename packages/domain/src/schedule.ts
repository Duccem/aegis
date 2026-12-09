// application/cron/cron-job.ts
export type CronSchedule =
  | { pattern: string; timezone?: string } // "0 3 * * *"
  | { everyMs: number }; // cada N ms

export type CronJobOptions = {
  attempts?: number; // reintentos si run() lanza
  backoffMs?: number;
  timeoutMs?: number; // tiempo máximo por ejecución
  allowOverlap?: boolean; // por defecto false: nunca dos ejecuciones a la vez
};

export interface CronJobContext {
  executionId: string; // único por disparo, se mantiene en los reintentos
  scheduledAt: Date;
  attempt: number;
  signal: AbortSignal; // se aborta al vencer el timeout o en el shutdown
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
  abstract trigger(name: string): Promise<void>; // ejecutar ya, para operación o soporte
  abstract stop(): Promise<void>;
}

export class CronJobTimeoutError extends Error {
  constructor(name: string, ms: number) {
    super(`El cron "${name}" superó el timeout de ${ms} ms`);
  }
}
