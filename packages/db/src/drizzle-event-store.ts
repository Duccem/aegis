import {
  type DomainEvent,
  EventStore,
  type SerializedDomainEvent,
} from "@aegis/domain/event";
import type { Repository } from "@aegis/domain/repository";
import { asc, eq, inArray, isNull, sql } from "drizzle-orm";

import type { Database } from "./index";
import { domainEventOutbox } from "./schema/outbox";

type DatabaseTransaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];
type Executor = Database | DatabaseTransaction;

/** Lo que el store necesita del DomainEventRegistry de @aegis/jobs. */
export type DomainEventSerializer = {
  serialize(event: DomainEvent): SerializedDomainEvent;
  deserialize(data: SerializedDomainEvent): DomainEvent;
};

/**
 * Event store (outbox) sobre Postgres.
 *
 * - `append` inserta en `domain_event_outbox`. Si se registra en un
 *   DrizzleUnitOfWork, usa la transacción del caso de uso, así que los eventos
 *   se guardan si y solo si se guarda el agregado.
 * - `consume` bloquea un lote con `FOR UPDATE SKIP LOCKED` (varias instancias
 *   del relay no se pisan), llama al handler y borra las filas en la misma
 *   transacción. Si el handler lanza se hace rollback y los eventos siguen
 *   pendientes (at-least-once); se anota `attempts` y `last_error`.
 * - Las filas que no se pueden deserializar se marcan con `failed_at` y dejan
 *   de entregarse.
 */
export class DrizzleEventStore extends EventStore implements Repository {
  private transaction: DatabaseTransaction | null = null;

  constructor(
    private readonly db: Database,
    private readonly serializer: DomainEventSerializer,
  ) {
    super();
  }

  transacting(transaction: DatabaseTransaction | null): void {
    this.transaction = transaction;
  }

  async append(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) return;

    await this.executor.insert(domainEventOutbox).values(
      events.map((event) => ({
        eventId: event.id,
        eventName: event.name,
        payload: this.serializer.serialize(event),
        occurredOn: event.occurredOn,
      })),
    );
  }

  async consume(
    batch: number,
    handler: (events: DomainEvent[]) => Promise<void>,
  ): Promise<number> {
    let claimed: number[] = [];

    try {
      return await this.db.transaction(async (tx) => {
        const rows = await tx
          .select({
            position: domainEventOutbox.position,
            payload: domainEventOutbox.payload,
          })
          .from(domainEventOutbox)
          .where(isNull(domainEventOutbox.failedAt))
          .orderBy(asc(domainEventOutbox.position))
          .limit(batch)
          .for("update", { skipLocked: true });

        if (rows.length === 0) return 0;

        const events: DomainEvent[] = [];
        const delivered: number[] = [];
        const failed: { position: number; error: string }[] = [];

        for (const row of rows) {
          try {
            events.push(this.serializer.deserialize(row.payload));
            delivered.push(row.position);
          } catch (error) {
            failed.push({ position: row.position, error: String(error) });
          }
        }

        for (const { position, error } of failed) {
          await tx
            .update(domainEventOutbox)
            .set({ failedAt: new Date(), lastError: error })
            .where(eq(domainEventOutbox.position, position));
        }
        if (failed.length > 0) {
          console.error(
            `[DrizzleEventStore] ${failed.length} evento(s) marcados como fallidos`,
            failed.map((f) => f.error),
          );
        }

        claimed = delivered;
        if (events.length > 0) await handler(events);

        if (delivered.length > 0) {
          await tx
            .delete(domainEventOutbox)
            .where(inArray(domainEventOutbox.position, delivered));
        }
        return events.length;
      });
    } catch (error) {
      if (claimed.length > 0) {
        await this.db
          .update(domainEventOutbox)
          .set({
            attempts: sql`${domainEventOutbox.attempts} + 1`,
            lastError: String(error),
          })
          .where(inArray(domainEventOutbox.position, claimed))
          .catch(() => undefined); // no tapar el error original
      }
      throw error;
    }
  }

  private get executor(): Executor {
    return this.transaction ?? this.db;
  }
}
