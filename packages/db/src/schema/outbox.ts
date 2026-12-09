import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { SerializedDomainEvent } from "@aegis/domain/event";

/**
 * Outbox de eventos de dominio: se escriben en la misma transacción que el
 * agregado y el OutboxRelay los publica después en el bus.
 */
export const domainEventOutbox = pgTable(
  "domain_event_outbox",
  {
    // Orden de inserción: los eventos se publican en este orden
    position: bigint("position", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),
    eventId: uuid("event_id").notNull().unique(),
    eventName: text("event_name").notNull(),
    payload: jsonb("payload").$type<SerializedDomainEvent>().notNull(),
    occurredOn: timestamp("occurred_on", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    attempts: integer("attempts").default(0).notNull(),
    lastError: text("last_error"),
    // Eventos que no se pueden deserializar: quedan aquí para inspección
    failedAt: timestamp("failed_at", { withTimezone: true }),
  },
  (table) => [index("domain_event_outbox_failed_at_idx").on(table.failedAt)],
);
