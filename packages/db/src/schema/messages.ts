import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  inet,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { timestamps, ts } from "./columns";
import {
  analysisStatus,
  authResult,
  messageCategory,
  messageDirection,
  recipientType,
  verdict,
} from "./enums";
import { mailboxes, mailTenants } from "./mail-tenants";
import { simulationTargets } from "./training";
import { v7 } from "uuid";

/**
 * Una copia de un correo en un buzón. Solo metadatos: el cuerpo no se guarda.
 * El mismo correo enviado a 40 personas genera 40 filas con el mismo internetMessageId.
 */
export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    /** Id del mensaje en el proveedor (sirve para moverlo o borrarlo). */
    externalMessageId: text("external_message_id").notNull(),
    /** Header Message-ID: agrupa las copias del mismo correo entre buzones (campañas). */
    internetMessageId: text("internet_message_id"),
    conversationId: text("conversation_id"),
    folder: text("folder"),
    direction: messageDirection("direction").notNull(),

    subject: text("subject"),
    fromAddress: text("from_address"),
    fromName: text("from_name"),
    fromDomain: text("from_domain"),
    senderAddress: text("sender_address"), // puede diferir de From (envío en nombre de)
    replyToAddress: text("reply_to_address"),
    returnPath: text("return_path"),
    originatingIp: inet("originating_ip"),

    spf: authResult("spf"),
    dkim: authResult("dkim"),
    dmarc: authResult("dmarc"),

    sentAt: ts("sent_at"),
    receivedAt: ts("received_at").notNull(),
    sizeBytes: integer("size_bytes"),
    hasAttachments: boolean("has_attachments").notNull().default(false),

    /** Hash del cuerpo normalizado: detecta la misma campaña aunque cambie el asunto. */
    bodySha256: text("body_sha256"),
    /** Solo los headers que usan los analizadores, no todos. */
    headers: jsonb("headers").$type<Record<string, string | string[]>>(),

    analysisStatus: analysisStatus("analysis_status")
      .notNull()
      .default("pending"),
    /** Desnormalizado desde la última corrida de análisis, para filtrar rápido en el dashboard. */
    riskScore: real("risk_score"),
    verdict: verdict("verdict"),
    /** Tipo de correo (marketing, transaccional...): mide el ruido que filtra el pipeline. */
    category: messageCategory("category"),
    /**
     * Si es un correo de una campaña de simulación propia. El pipeline lo reconoce
     * (header firmado o remitente registrado) y no abre un incidente real.
     */
    simulationTargetId: uuid("simulation_target_id").references(
      () => simulationTargets.id,
      { onDelete: "set null" },
    ),
    isQuarantined: boolean("is_quarantined").notNull().default(false),
    /** El cron de retención borra los mensajes después de esta fecha. */
    retainUntil: ts("retain_until"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("messages_mailbox_external_uq").on(
      t.mailboxId,
      t.externalMessageId,
    ),
    index("messages_tenant_received_idx").on(t.tenantId, t.receivedAt),
    index("messages_internet_id_idx").on(t.tenantId, t.internetMessageId),
    index("messages_from_domain_idx").on(t.tenantId, t.fromDomain),
    index("messages_body_hash_idx").on(t.tenantId, t.bodySha256),
    index("messages_flagged_idx")
      .on(t.tenantId, t.receivedAt)
      .where(sql`${t.verdict} in ('suspicious', 'malicious')`),
    index("messages_tenant_category_idx").on(t.tenantId, t.category),
    index("messages_simulation_target_idx")
      .on(t.simulationTargetId)
      .where(sql`${t.simulationTargetId} is not null`),
    index("messages_retention_idx")
      .on(t.retainUntil)
      .where(sql`${t.retainUntil} is not null`),
  ],
);

export const messageRecipients = pgTable(
  "message_recipients",
  {
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    type: recipientType("type").notNull(),
    address: text("address").notNull(),
    name: text("name"),
    isExternal: boolean("is_external").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.messageId, t.type, t.address] }),
    index("message_recipients_address_idx").on(t.address),
  ],
);

export const messageUrls = pgTable(
  "message_urls",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    domain: text("domain").notNull(),
    /** Texto visible del enlace: "Ver factura" apuntando a otro dominio es una señal. */
    displayText: text("display_text"),
    finalUrl: text("final_url"),
    redirectChain: jsonb("redirect_chain").$type<string[]>(),
    domainAgeDays: integer("domain_age_days"),
    verdict: verdict("verdict").notNull().default("unknown"),
    checkedAt: ts("checked_at"),
  },
  (t) => [
    index("message_urls_message_idx").on(t.messageId),
    index("message_urls_domain_idx").on(t.domain),
  ],
);

export const messageAttachments = pgTable(
  "message_attachments",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    externalAttachmentId: text("external_attachment_id"),
    filename: text("filename"),
    declaredContentType: text("declared_content_type"),
    /** Tipo real por magic bytes: un .pdf que es un ejecutable es una señal fuerte. */
    detectedContentType: text("detected_content_type"),
    sizeBytes: integer("size_bytes"),
    sha256: text("sha256"),
    hasMacros: boolean("has_macros"),
    isEncrypted: boolean("is_encrypted"),
    verdict: verdict("verdict").notNull().default("unknown"),
    checkedAt: ts("checked_at"),
  },
  (t) => [
    index("message_attachments_message_idx").on(t.messageId),
    index("message_attachments_sha256_idx").on(t.sha256),
  ],
);

