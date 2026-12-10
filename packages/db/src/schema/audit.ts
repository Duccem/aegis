import { index, inet, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { organization, user } from "./auth";
import { ts } from "./columns";
import { v7 } from "uuid";

/**
 * Quién hizo o vio qué. Obligatorio en un sistema con acceso a todos los correos de una empresa:
 * se registra también cuando un analista abre el detalle de un mensaje.
 * Solo se inserta, nunca se actualiza ni se borra.
 */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    /** "system" para acciones automáticas (workers, crons). */
    actorType: text("actor_type").notNull().default("user"),
    action: text("action").notNull(), // "message.viewed", "remediation.requested", "rule.updated", "tenant.connected"...
    targetType: text("target_type"),
    targetId: text("target_id"),
    ipAddress: inet("ip_address"),
    userAgent: text("user_agent"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    occurredAt: ts("occurred_at").notNull().defaultNow(),
  },
  (t) => [
    index("audit_log_org_time_idx").on(t.organizationId, t.occurredAt),
    index("audit_log_target_idx").on(t.targetType, t.targetId),
    index("audit_log_actor_idx").on(t.actorUserId, t.occurredAt),
  ],
);

