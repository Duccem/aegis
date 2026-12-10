import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { timestamps, ts } from "./columns";
import { lifecycleEventType, subscriptionStatus } from "./enums";
import { mailboxes, mailTenants } from "./mail-tenants";
import { v7 } from "uuid";

/**
 * Suscripciones push del proveedor.
 * Microsoft: suscripción de Graph (/subscriptions). Google: users.watch sobre Pub/Sub.
 */
export const providerSubscriptions = pgTable(
  "provider_subscriptions",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    /** subscriptionId de Graph (null en Google, que no lo devuelve). */
    externalSubscriptionId: text("external_subscription_id"),
    resource: text("resource").notNull(),
    /**
     * SHA-256 del clientState, no el valor en claro.
     * En el webhook: sha256(n.clientState) y timingSafeEqual contra esto.
     */
    clientStateHash: text("client_state_hash"),
    expiresAt: ts("expires_at").notNull(),
    status: subscriptionStatus("status").notNull().default("active"),
    lastRenewedAt: ts("last_renewed_at"),
    lastNotificationAt: ts("last_notification_at"),
    consecutiveFailures: integer("consecutive_failures").notNull().default(0),
    lastError: text("last_error"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("provider_subscriptions_external_uq").on(
      t.externalSubscriptionId,
    ),
    index("provider_subscriptions_mailbox_idx").on(t.mailboxId),
    // El cron de renovación consulta solo las activas, ordenadas por vencimiento
    index("provider_subscriptions_due_idx")
      .on(t.expiresAt)
      .where(sql`${t.status} = 'active'`),
  ],
);

/** Historial de eventos de cada suscripción: alimenta el panel de salud del sistema. */
export const subscriptionEvents = pgTable(
  "subscription_events",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    subscriptionId: uuid("subscription_id")
      .notNull()
      .references(() => providerSubscriptions.id, { onDelete: "cascade" }),
    type: lifecycleEventType("type").notNull(),
    details: jsonb("details").$type<Record<string, unknown>>(),
    occurredAt: ts("occurred_at").notNull().defaultNow(),
  },
  (t) => [
    index("subscription_events_sub_time_idx").on(
      t.subscriptionId,
      t.occurredAt,
    ),
  ],
);

/**
 * Cursor de sincronización incremental por buzón y carpeta.
 * Microsoft: deltaLink (la delta de mensajes es por carpeta). Google: historyId (folder = "*").
 */
export const mailboxSyncCursors = pgTable(
  "mailbox_sync_cursors",
  {
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    folder: text("folder").notNull(), // "inbox", "junkemail", "*"
    cursor: text("cursor"),
    lastSyncedAt: ts("last_synced_at"),
    /** Correos encontrados por delta que no llegaron por webhook: si sube, los webhooks están fallando. */
    lastSyncRecoveredCount: integer("last_sync_recovered_count")
      .notNull()
      .default(0),
    ...timestamps,
  },
  (t) => [primaryKey({ columns: [t.mailboxId, t.folder] })],
);

