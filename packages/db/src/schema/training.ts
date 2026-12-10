import { sql } from "drizzle-orm";
import {
  index,
  inet,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { organization, user } from "./auth";
import { timestamps, ts } from "./columns";
import {
  campaignStatus,
  simulationDifficulty,
  simulationEventType,
  simulationTargetStatus,
  simulationVector,
  threatType,
  trainingAssignmentSource,
  trainingAssignmentStatus,
} from "./enums";
import { mailboxes, mailTenants } from "./mail-tenants";
import { v7 } from "uuid";

// ─── Simulaciones de phishing ──────────────────────────────────

/** Plantillas de correos falsos. organizationId null = biblioteca global de Aegis. */
export const simulationTemplates = pgTable(
  "simulation_templates",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    organizationId: uuid("organization_id").references(() => organization.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    threatType: threatType("threat_type").notNull(),
    vector: simulationVector("vector").notNull(),
    difficulty: simulationDifficulty("difficulty").notNull(),
    language: text("language").notNull().default("es"),
    senderName: text("sender_name").notNull(),
    senderAddress: text("sender_address").notNull(),
    subject: text("subject").notNull(),
    /** Contenido propio (no es correo de clientes): se puede guardar. Admite variables {{firstName}}, {{trackingUrl}}... */
    bodyHtml: text("body_html").notNull(),
    /** Página que ve quien hace click: explica qué señales debió notar. */
    landingPageHtml: text("landing_page_html"),
    createdByUserId: uuid("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [index("simulation_templates_org_idx").on(t.organizationId)],
);

export const simulationCampaigns = pgTable(
  "simulation_campaigns",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    status: campaignStatus("status").notNull().default("draft"),
    scheduledAt: ts("scheduled_at"),
    /** Reparte los envíos en esta ventana para que no lleguen todos a la vez. */
    sendWindowHours: integer("send_window_hours").notNull().default(0),
    startedAt: ts("started_at"),
    completedAt: ts("completed_at"),
    createdByUserId: uuid("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [
    index("simulation_campaigns_tenant_status_idx").on(t.tenantId, t.status),
  ],
);

/** Una persona dentro de una campaña. Los timestamps de resultado se desnormalizan desde los eventos. */
export const simulationTargets = pgTable(
  "simulation_targets",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => simulationCampaigns.id, { onDelete: "cascade" }),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    templateId: uuid("template_id")
      .notNull()
      .references(() => simulationTemplates.id, { onDelete: "restrict" }),
    /** Token aleatorio en los enlaces y el pixel: identifica a la persona sin exponer su id. */
    trackingToken: text("tracking_token").notNull(),
    status: simulationTargetStatus("status").notNull().default("pending"),
    scheduledSendAt: ts("scheduled_send_at"),
    sentAt: ts("sent_at"),
    openedAt: ts("opened_at"),
    clickedAt: ts("clicked_at"),
    /** Solo se registra que ingresó credenciales: las credenciales nunca se guardan. */
    credentialsSubmittedAt: ts("credentials_submitted_at"),
    reportedAt: ts("reported_at"),
    error: text("error"),
  },
  (t) => [
    uniqueIndex("simulation_targets_campaign_mailbox_uq").on(
      t.campaignId,
      t.mailboxId,
    ),
    uniqueIndex("simulation_targets_token_uq").on(t.trackingToken),
    index("simulation_targets_mailbox_idx").on(t.mailboxId),
    // Cola del worker de envío
    index("simulation_targets_due_idx")
      .on(t.scheduledSendAt)
      .where(sql`${t.status} = 'pending'`),
  ],
);

/** Lo que hizo cada persona con el correo simulado. */
export const simulationEvents = pgTable(
  "simulation_events",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    targetId: uuid("target_id")
      .notNull()
      .references(() => simulationTargets.id, { onDelete: "cascade" }),
    type: simulationEventType("type").notNull(),
    ipAddress: inet("ip_address"),
    userAgent: text("user_agent"),
    /** Sin datos ingresados por la persona en la landing. */
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    occurredAt: ts("occurred_at").notNull().defaultNow(),
  },
  (t) => [
    index("simulation_events_target_time_idx").on(t.targetId, t.occurredAt),
  ],
);

// ─── Training ──────────────────────────────────────────────────

/** Módulos de training. organizationId null = contenido global de Aegis. */
export const trainingModules = pgTable(
  "training_modules",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    organizationId: uuid("organization_id").references(() => organization.id, {
      onDelete: "cascade",
    }),
    title: text("title").notNull(),
    description: text("description"),
    /** Tipos de amenaza que enseña a reconocer: se usa para sugerir el módulo correcto. */
    threatTypes: threatType("threat_types")
      .array()
      .notNull()
      .default(sql`'{}'::threat_type[]`),
    language: text("language").notNull().default("es"),
    durationMinutes: integer("duration_minutes"),
    contentUrl: text("content_url").notNull(),
    ...timestamps,
  },
  (t) => [index("training_modules_org_idx").on(t.organizationId)],
);

export const trainingAssignments = pgTable(
  "training_assignments",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    moduleId: uuid("module_id")
      .notNull()
      .references(() => trainingModules.id, { onDelete: "restrict" }),
    source: trainingAssignmentSource("source").notNull(),
    /** Simulación en la que cayó, si source = "simulation_failure". */
    simulationTargetId: uuid("simulation_target_id").references(
      () => simulationTargets.id,
      { onDelete: "set null" },
    ),
    status: trainingAssignmentStatus("status").notNull().default("assigned"),
    /** Los empleados no tienen cuenta en Aegis: acceden con un enlace con token. */
    accessToken: text("access_token").notNull(),
    /** null = la asignó el sistema (sugerencia por riesgo o simulación fallida). */
    assignedByUserId: uuid("assigned_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    assignedAt: ts("assigned_at").notNull().defaultNow(),
    dueAt: ts("due_at"),
    startedAt: ts("started_at"),
    completedAt: ts("completed_at"),
    score: real("score"), // 0-100, si el módulo tiene evaluación
  },
  (t) => [
    uniqueIndex("training_assignments_token_uq").on(t.accessToken),
    index("training_assignments_mailbox_idx").on(t.mailboxId, t.status),
    index("training_assignments_tenant_status_idx").on(
      t.tenantId,
      t.status,
      t.dueAt,
    ),
  ],
);

