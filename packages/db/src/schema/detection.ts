import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  real,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { timestamps, ts } from "./columns";
import {
  analysisStatus,
  indicatorType,
  listType,
  messageCategory,
  pipelineStage,
  severity,
  threatType,
  verdict,
} from "./enums";
import { mailTenants } from "./mail-tenants";
import { messages } from "./messages";
import { v7 } from "uuid";

/** Reglas personalizadas por tenant (tenantId null = regla global del sistema). */
export const detectionRules = pgTable(
  "detection_rules",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id").references(() => mailTenants.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    description: text("description"),
    enabled: boolean("enabled").notNull().default(true),
    /** Árbol de condiciones que evalúa el motor de reglas. */
    conditions: jsonb("conditions").$type<unknown>().notNull(),
    weight: real("weight").notNull(),
    severity: severity("severity").notNull(),
    threatType: threatType("threat_type"),
    version: integer("version").notNull().default(1),
    createdByUserId: text("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (t) => [index("detection_rules_tenant_idx").on(t.tenantId, t.enabled)],
);

/** Una corrida del pipeline sobre un mensaje. Se puede re-analizar al cambiar reglas o threat intel. */
export const messageAnalyses = pgTable(
  "message_analyses",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    pipelineVersion: text("pipeline_version").notNull(),
    status: analysisStatus("status").notNull().default("pending"),
    riskScore: real("risk_score"), // 0-100
    verdict: verdict("verdict"),
    threatType: threatType("threat_type"),
    category: messageCategory("category"),
    /** Última etapa que corrió. Si es anterior a "llm", el pipeline cortó antes (ruido o amenaza obvia). */
    stoppedAtStage: pipelineStage("stopped_at_stage"),
    /** Por qué cortó: "ALLOWLISTED_SENDER", "BULK_MARKETING", "KNOWN_MALICIOUS_URL"... */
    stopReason: text("stop_reason"),
    startedAt: ts("started_at"),
    completedAt: ts("completed_at"),
    error: text("error"),
  },
  (t) => [
    index("message_analyses_message_idx").on(t.messageId, t.startedAt),
    // Métricas del embudo: cuántos mensajes descarta cada etapa
    index("message_analyses_stage_idx").on(t.stoppedAtStage, t.completedAt),
  ],
);

/** Lo que devolvió el LLM en una corrida de análisis: auditable y con costo. */
export const llmClassifications = pgTable(
  "llm_classifications",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    analysisId: uuid("analysis_id")
      .notNull()
      .references(() => messageAnalyses.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(), // "anthropic", "openai"...
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    verdict: verdict("verdict").notNull(),
    threatType: threatType("threat_type"),
    category: messageCategory("category"),
    confidence: real("confidence"), // 0-1
    /** Explicación del modelo: se muestra al analista junto a las señales. */
    reasoning: text("reasoning"),
    /** Salida estructurada completa del modelo (sin el contenido del correo). */
    output: jsonb("output").$type<Record<string, unknown>>(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    costUsd: numeric("cost_usd", { precision: 12, scale: 6 }),
    latencyMs: integer("latency_ms"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("llm_classifications_analysis_idx").on(t.analysisId),
    index("llm_classifications_model_time_idx").on(t.model, t.createdAt),
  ],
);

/** Cada señal que aportó un analizador: es lo que el analista ve en "por qué se marcó". */
export const detectionSignals = pgTable(
  "detection_signals",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    analysisId: uuid("analysis_id")
      .notNull()
      .references(() => messageAnalyses.id, { onDelete: "cascade" }),
    analyzer: text("analyzer").notNull(), // "auth", "lookalike", "url", "attachment", "behavior", "rule", "llm"
    code: text("code").notNull(), // "DMARC_FAIL", "LOOKALIKE_DOMAIN", "FIRST_TIME_SENDER"...
    weight: real("weight").notNull(), // aporte al score
    severity: severity("severity").notNull(),
    description: text("description").notNull(),
    evidence: jsonb("evidence").$type<Record<string, unknown>>(),
    ruleId: uuid("rule_id").references(() => detectionRules.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    index("detection_signals_analysis_idx").on(t.analysisId),
    index("detection_signals_code_idx").on(t.code),
  ],
);

/** Listas permitidas y bloqueadas por tenant. */
export const senderLists = pgTable(
  "sender_lists",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    listType: listType("list_type").notNull(),
    indicatorType: indicatorType("indicator_type").notNull(),
    value: text("value").notNull(),
    reason: text("reason"),
    expiresAt: ts("expires_at"),
    createdByUserId: text("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("sender_lists_uq").on(
      t.tenantId,
      t.listType,
      t.indicatorType,
      t.value,
    ),
  ],
);

/** Threat intel global (feeds externos). Lo actualiza un cron. */
export const threatIndicators = pgTable(
  "threat_indicators",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    type: indicatorType("type").notNull(),
    value: text("value").notNull(),
    source: text("source").notNull(), // "urlhaus", "openphish", "internal"...
    severity: severity("severity").notNull(),
    threatType: threatType("threat_type"),
    firstSeenAt: ts("first_seen_at").notNull().defaultNow(),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
    expiresAt: ts("expires_at"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  },
  (t) => [
    uniqueIndex("threat_indicators_uq").on(t.type, t.value, t.source),
    index("threat_indicators_lookup_idx").on(t.type, t.value),
    index("threat_indicators_expiry_idx").on(t.expiresAt),
  ],
);

