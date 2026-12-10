import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { timestamps, ts } from "./columns";
import {
  incidentStatus,
  remediationAction,
  remediationStatus,
  severity,
  threatType,
  verdict,
} from "./enums";
import { mailboxes, mailTenants } from "./mail-tenants";
import { messages } from "./messages";
import { v7 } from "uuid";

/** La amenaza detectada. Agrupa todas las copias de una misma campaña dentro del tenant. */
export const incidents = pgTable(
  "incidents",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    /** Número legible por tenant (INC-42), lo asigna la aplicación. */
    number: integer("number").notNull(),
    title: text("title").notNull(),
    threatType: threatType("threat_type").notNull(),
    severity: severity("severity").notNull(),
    status: incidentStatus("status").notNull().default("open"),
    /** Agrupa la campaña: todas las copias con este Message-ID o este hash de cuerpo. */
    groupingKey: text("grouping_key"),
    assignedToUserId: uuid("assigned_to_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    affectedMailboxCount: integer("affected_mailbox_count")
      .notNull()
      .default(0),
    openedAt: ts("opened_at").notNull().defaultNow(),
    acknowledgedAt: ts("acknowledged_at"),
    resolvedAt: ts("resolved_at"),
    resolutionNote: text("resolution_note"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("incidents_tenant_number_uq").on(t.tenantId, t.number),
    index("incidents_tenant_status_idx").on(t.tenantId, t.status, t.openedAt),
    // Evita abrir dos incidentes abiertos para la misma campaña (idempotencia ante reintentos)
    uniqueIndex("incidents_open_grouping_uq")
      .on(t.tenantId, t.groupingKey)
      .where(sql`${t.status} in ('open', 'investigating')`),
  ],
);

export const incidentMessages = pgTable(
  "incident_messages",
  {
    incidentId: uuid("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    addedAt: ts("added_at").notNull().defaultNow(),
    /** Si el usuario hizo click en algún enlace (cuando hay telemetría para saberlo). */
    userClicked: boolean("user_clicked"),
  },
  (t) => [
    primaryKey({ columns: [t.incidentId, t.messageId] }),
    index("incident_messages_message_idx").on(t.messageId),
  ],
);

export type ResponsePolicyConditions = {
  minSeverity?: (typeof severity.enumValues)[number];
  threatTypes?: (typeof threatType.enumValues)[number][];
  minRiskScore?: number; // 0-100
  /** Solo aplica a buzones VIP. */
  vipOnly?: boolean;
  /** Mínimo de buzones afectados (campañas masivas). */
  minAffectedMailboxes?: number;
};

export type ResponsePolicyAction =
  | {
      type: (typeof remediationAction.enumValues)[number];
      /** true = se crea en "awaiting_approval" y espera a un admin. */
      requireApproval: boolean;
    }
  | {
      type: "notify";
      channelIds: string[];
    }
  | {
      type: "assign_training";
      trainingModuleId: string;
    };

/**
 * Reglas de la empresa para responder a las amenazas: qué hacer automáticamente
 * y qué dejar esperando a un admin. Se evalúan por prioridad; la primera que
 * coincide gana (o todas, si stopProcessing es false).
 */
export const responsePolicies = pgTable(
  "response_policies",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    enabled: boolean("enabled").notNull().default(true),
    /** Menor número = se evalúa antes. */
    priority: integer("priority").notNull().default(100),
    stopProcessing: boolean("stop_processing").notNull().default(true),
    conditions: jsonb("conditions").$type<ResponsePolicyConditions>().notNull(),
    actions: jsonb("actions").$type<ResponsePolicyAction[]>().notNull(),
    version: integer("version").notNull().default(1),
    createdByUserId: uuid("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [
    index("response_policies_tenant_idx").on(t.tenantId, t.enabled, t.priority),
  ],
);

/** Acciones sobre los buzones. Cada una es un job con su propia clave de idempotencia. */
export const remediationActions = pgTable(
  "remediation_actions",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    incidentId: uuid("incident_id").references(() => incidents.id, {
      onDelete: "set null",
    }),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    action: remediationAction("action").notNull(),
    status: remediationStatus("status").notNull().default("pending"),
    /** Política que la originó. null = la pidió un usuario a mano. */
    policyId: uuid("policy_id").references(() => responsePolicies.id, {
      onDelete: "set null",
    }),
    /** null = acción automática del sistema. */
    requestedByUserId: uuid("requested_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    /** Admin que aprobó o rechazó (cuando status pasó por "awaiting_approval"). */
    decidedByUserId: uuid("decided_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    decidedAt: ts("decided_at"),
    idempotencyKey: text("idempotency_key").notNull(),
    attempts: integer("attempts").notNull().default(0),
    requestedAt: ts("requested_at").notNull().defaultNow(),
    completedAt: ts("completed_at"),
    error: text("error"),
  },
  (t) => [
    uniqueIndex("remediation_actions_idempotency_uq").on(t.idempotencyKey),
    index("remediation_actions_incident_idx").on(t.incidentId),
    index("remediation_actions_message_idx").on(t.messageId),
    // Cola del worker
    index("remediation_actions_pending_idx")
      .on(t.requestedAt)
      .where(sql`${t.status} in ('pending', 'in_progress')`),
    // Bandeja de aprobaciones del admin
    index("remediation_actions_approval_idx")
      .on(t.tenantId, t.requestedAt)
      .where(sql`${t.status} = 'awaiting_approval'`),
  ],
);

/** Timeline del incidente: lo que se muestra en el dashboard. */
export const incidentEvents = pgTable(
  "incident_events",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    incidentId: uuid("incident_id")
      .notNull()
      .references(() => incidents.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // "opened", "message_added", "status_changed", "assigned", "comment", "remediation"...
    actorUserId: uuid("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    data: jsonb("data").$type<Record<string, unknown>>(),
    occurredAt: ts("occurred_at").notNull().defaultNow(),
  },
  (t) => [
    index("incident_events_incident_time_idx").on(t.incidentId, t.occurredAt),
  ],
);

/** Correos que los empleados reportaron como phishing (botón "Reportar"). */
export const userReports = pgTable(
  "user_reports",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    reportedByMailboxId: uuid("reported_by_mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    comment: text("comment"),
    /** Resultado de la revisión: sirve para medir falsos negativos del sistema. */
    reviewVerdict: verdict("review_verdict"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    reviewedAt: ts("reviewed_at"),
    reportedAt: ts("reported_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("user_reports_message_reporter_uq").on(
      t.messageId,
      t.reportedByMailboxId,
    ),
    index("user_reports_tenant_pending_idx")
      .on(t.tenantId, t.reportedAt)
      .where(sql`${t.reviewedAt} is null`),
  ],
);

