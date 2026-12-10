import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";

import { organization, user } from "./auth";
import { timestamps, ts } from "./columns";
import { notificationChannelType, notificationStatus, severity } from "./enums";
import { incidents, remediationActions } from "./incidents";
import { v7 } from "uuid";

export type NotificationChannelConfig =
  | { type: "email"; recipients: string[] }
  | { type: "teams" | "slack" | "webhook"; urlEncrypted: string };

/** Canales por los que se avisa a los admins de una organización. */
export const notificationChannels = pgTable(
  "notification_channels",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    type: notificationChannelType("type").notNull(),
    name: text("name").notNull(),
    /** Las URLs de webhook llevan secretos: se guardan cifradas, nunca en claro. */
    config: jsonb("config").$type<NotificationChannelConfig>().notNull(),
    enabled: boolean("enabled").notNull().default(true),
    /** Solo notifica incidentes con esta severidad o mayor. */
    minSeverity: severity("min_severity").notNull().default("medium"),
    /** Eventos a los que está suscrito: "incident.opened", "remediation.awaiting_approval"... Vacío = todos. */
    events: text("events")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    createdByUserId: uuid("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [index("notification_channels_org_idx").on(t.organizationId)],
);

/** Cada envío de una notificación: cola del worker e historial. */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    channelId: uuid("channel_id").references(() => notificationChannels.id, {
      onDelete: "set null",
    }),
    event: text("event").notNull(), // "incident.opened", "remediation.awaiting_approval", "tenant.disconnected"...
    incidentId: uuid("incident_id").references(() => incidents.id, {
      onDelete: "set null",
    }),
    remediationActionId: uuid("remediation_action_id").references(
      () => remediationActions.id,
      { onDelete: "set null" },
    ),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: notificationStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    createdAt: ts("created_at").notNull().defaultNow(),
    sentAt: ts("sent_at"),
  },
  (t) => [
    index("notifications_org_time_idx").on(t.organizationId, t.createdAt),
    index("notifications_incident_idx").on(t.incidentId),
    index("notifications_pending_idx")
      .on(t.createdAt)
      .where(sql`${t.status} = 'pending'`),
  ],
);

