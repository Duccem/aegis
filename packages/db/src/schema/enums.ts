import { pgEnum } from "drizzle-orm/pg-core";

export const mailProvider = pgEnum("mail_provider", ["microsoft", "google"]);

export const tenantStatus = pgEnum("tenant_status", [
  "pending", // consentimiento iniciado
  "connected",
  "syncing", // sincronización inicial en curso
  "disconnected", // revocaron el consentimiento (401/403 de la API)
  "error",
]);

export const mailboxStatus = pgEnum("mailbox_status", [
  "active",
  "excluded",
  "deleted",
]);

export const subscriptionStatus = pgEnum("subscription_status", [
  "active",
  "renewing",
  "failed",
  "removed",
]);

/** Los tres primeros coinciden con los lifecycle events de Microsoft Graph. */
export const lifecycleEventType = pgEnum("lifecycle_event_type", [
  "reauthorizationRequired",
  "subscriptionRemoved",
  "missed",
  "created",
  "renewed",
  "renew_failed",
]);

export const messageDirection = pgEnum("message_direction", [
  "inbound",
  "outbound",
  "internal",
]);

export const authResult = pgEnum("auth_result", [
  "pass",
  "fail",
  "softfail",
  "neutral",
  "none",
  "temperror",
  "permerror",
]);

export const analysisStatus = pgEnum("analysis_status", [
  "pending",
  "running",
  "completed",
  "failed",
]);

export const verdict = pgEnum("verdict", [
  "clean",
  "suspicious",
  "malicious",
  "spam",
  "unknown",
]);

export const severity = pgEnum("severity", [
  "info",
  "low",
  "medium",
  "high",
  "critical",
]);

export const threatType = pgEnum("threat_type", [
  "phishing",
  "malware",
  "bec", // business email compromise / suplantación de ejecutivo
  "vendor_compromise",
  "account_takeover",
  "lookalike_domain",
  "spoofing",
  "malicious_oauth_app",
  "data_exfiltration",
  "other",
]);

export const recipientType = pgEnum("recipient_type", ["to", "cc", "bcc"]);

export const indicatorType = pgEnum("indicator_type", [
  "domain",
  "url",
  "ip",
  "sha256",
  "email",
]);

export const incidentStatus = pgEnum("incident_status", [
  "open",
  "investigating",
  "remediated",
  "resolved",
  "false_positive",
]);

export const remediationAction = pgEnum("remediation_action", [
  "quarantine",
  "delete",
  "release", // sacar de cuarentena
  "restore",
  "block_sender",
]);

export const remediationStatus = pgEnum("remediation_status", [
  "awaiting_approval", // la política pide que un admin la apruebe
  "rejected", // el admin la rechazó
  "pending",
  "in_progress",
  "succeeded",
  "failed",
  "skipped", // p. ej. el usuario ya lo había borrado
]);

export const listType = pgEnum("list_type", ["allow", "block"]);

export const mailboxRuleChangeType = pgEnum("mailbox_rule_change_type", [
  "created",
  "updated",
  "deleted",
]);

// ─── Pipeline ──────────────────────────────────────────────────

/** Etapas del pipeline, en orden: cada una puede cortar el análisis y descartar el ruido. */
export const pipelineStage = pgEnum("pipeline_stage", [
  "ingest",
  "sender_lists", // allow/block del tenant
  "threat_intel",
  "authentication", // SPF/DKIM/DMARC
  "heuristics",
  "behavior", // líneas base del remitente
  "rules",
  "llm",
]);

/** Clasificación del tipo de correo, independiente de si es amenaza. */
export const messageCategory = pgEnum("message_category", [
  "business",
  "personal",
  "transactional",
  "marketing",
  "newsletter",
  "notification",
  "spam",
  "simulation", // correo de una campaña de training propia
  "unknown",
]);

// ─── Notificaciones ────────────────────────────────────────────

export const notificationChannelType = pgEnum("notification_channel_type", [
  "email",
  "teams",
  "slack",
  "webhook",
]);

export const notificationStatus = pgEnum("notification_status", [
  "pending",
  "sent",
  "failed",
]);

// ─── Training y simulaciones ───────────────────────────────────

export const simulationVector = pgEnum("simulation_vector", [
  "link",
  "credential_harvest",
  "attachment",
  "reply", // BEC: busca que la persona responda
]);

export const simulationDifficulty = pgEnum("simulation_difficulty", [
  "easy",
  "medium",
  "hard",
]);

export const campaignStatus = pgEnum("campaign_status", [
  "draft",
  "scheduled",
  "running",
  "completed",
  "cancelled",
]);

export const simulationTargetStatus = pgEnum("simulation_target_status", [
  "pending",
  "sent",
  "failed",
]);

export const simulationEventType = pgEnum("simulation_event_type", [
  "sent",
  "delivered",
  "opened",
  "clicked",
  "credentials_submitted",
  "attachment_opened",
  "replied",
  "reported", // la respuesta correcta
]);

export const trainingAssignmentSource = pgEnum("training_assignment_source", [
  "risk_based", // sugerido por el score de riesgo
  "simulation_failure",
  "incident", // fue víctima o casi víctima de un ataque real
  "manual",
]);

export const trainingAssignmentStatus = pgEnum("training_assignment_status", [
  "assigned",
  "in_progress",
  "completed",
  "overdue",
  "cancelled",
]);
