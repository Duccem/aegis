import { sql } from "drizzle-orm";
import {
  boolean,
  index,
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
import { mailboxStatus, mailProvider, tenantStatus } from "./enums";
import { v7 } from "uuid";

export type MailTenantSettings = {
  autoQuarantineThreshold?: number; // 0-100
  retentionDays?: number;
  monitorJunkFolder?: boolean;
};

/** Un tenant de Microsoft 365 o un dominio de Google Workspace conectado a una organización. */
export const mailTenants = pgTable(
  "mail_tenants",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    provider: mailProvider("provider").notNull(),
    /** Microsoft: tid. Google: customerId del Workspace. */
    externalTenantId: text("external_tenant_id").notNull(),
    displayName: text("display_name"),
    primaryDomain: text("primary_domain"),
    /** Dominios verificados del tenant: detectan dominios parecidos y clasifican la dirección del correo. */
    verifiedDomains: text("verified_domains")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    status: tenantStatus("status").notNull().default("pending"),
    connectedByUserId: text("connected_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    connectedAt: ts("connected_at"),
    disconnectedAt: ts("disconnected_at"),
    lastErrorAt: ts("last_error_at"),
    lastError: text("last_error"),
    /** Configuración por tenant: umbrales de riesgo, auto-cuarentena, retención, etc. */
    settings: jsonb("settings")
      .$type<MailTenantSettings>()
      .notNull()
      .default({}),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("mail_tenants_provider_external_uq").on(
      t.provider,
      t.externalTenantId,
    ),
    index("mail_tenants_org_idx").on(t.organizationId),
  ],
);

/** Un buzón monitoreado dentro del tenant. */
export const mailboxes = pgTable(
  "mailboxes",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    /** Id del usuario en Graph o en Google Directory. */
    externalUserId: text("external_user_id").notNull(),
    email: text("email").notNull(),
    displayName: text("display_name"),
    jobTitle: text("job_title"),
    department: text("department"),
    /** Ejecutivos, finanzas, RRHH: objetivos típicos de BEC. Suben la prioridad en las colas. */
    isVip: boolean("is_vip").notNull().default(false),
    status: mailboxStatus("status").notNull().default("active"),
    /** Score de riesgo actual de la persona (0-100). Desnormalizado del último snapshot. */
    riskScore: real("risk_score"),
    riskScoreUpdatedAt: ts("risk_score_updated_at"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("mailboxes_tenant_external_uq").on(
      t.tenantId,
      t.externalUserId,
    ),
    index("mailboxes_tenant_email_idx").on(t.tenantId, t.email),
    // Ranking de "personas con más riesgo" en el dashboard
    index("mailboxes_tenant_risk_idx").on(t.tenantId, t.riskScore),
  ],
);

export type MailboxRiskFactors = {
  /** Correos maliciosos recibidos en la ventana. */
  targetedCount?: number;
  /** Clicks en enlaces de amenazas reales. */
  realClicks?: number;
  /** Simulaciones en las que cayó (click, credenciales, adjunto, respuesta). */
  simulationFailures?: number;
  /** Simulaciones o amenazas reales que reportó: baja el riesgo. */
  reportsSubmitted?: number;
  /** Inicios de sesión con riskFlags. */
  signInAnomalies?: number;
  /** Trainings completados en la ventana: baja el riesgo. */
  trainingsCompleted?: number;
  isVip?: boolean;
};

/**
 * Historial del score de riesgo por persona. Lo calcula un cron (p. ej. diario).
 * Sirve para mostrar la mejora en el tiempo después de los trainings.
 */
export const mailboxRiskSnapshots = pgTable(
  "mailbox_risk_snapshots",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    score: real("score").notNull(), // 0-100
    factors: jsonb("factors").$type<MailboxRiskFactors>().notNull(),
    /** Versión de la fórmula: si cambia, los scores no son comparables directamente. */
    modelVersion: text("model_version").notNull(),
    windowDays: integer("window_days").notNull(),
    computedAt: ts("computed_at").notNull().defaultNow(),
  },
  (t) => [
    index("mailbox_risk_snapshots_mailbox_time_idx").on(
      t.mailboxId,
      t.computedAt,
    ),
  ],
);

