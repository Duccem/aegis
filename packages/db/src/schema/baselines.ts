import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  inet,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { ts } from "./columns";
import { mailboxRuleChangeType } from "./enums";
import { mailboxes, mailTenants } from "./mail-tenants";
import { v7 } from "uuid";

/**
 * Relación remitente → buzón. Responde "¿esta persona le había escrito antes a este usuario?",
 * la señal clave para BEC y para proveedores comprometidos.
 */
export const senderRelationships = pgTable(
  "sender_relationships",
  {
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    senderAddress: text("sender_address").notNull(),
    senderDomain: text("sender_domain").notNull(),
    inboundCount: integer("inbound_count").notNull().default(0),
    /** Si el usuario le respondió alguna vez, la relación es mucho más confiable. */
    outboundCount: integer("outbound_count").notNull().default(0),
    firstSeenAt: ts("first_seen_at").notNull(),
    lastSeenAt: ts("last_seen_at").notNull(),
    /** Display names usados por esta dirección: un cambio repentino es una señal. */
    knownDisplayNames: text("known_display_names")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
  },
  (t) => [
    primaryKey({ columns: [t.mailboxId, t.senderAddress] }),
    index("sender_relationships_domain_idx").on(t.senderDomain),
  ],
);

/** Estadísticas por dominio remitente a nivel de tenant: "nadie en la empresa recibió nunca nada de este dominio". */
export const tenantSenderDomains = pgTable(
  "tenant_sender_domains",
  {
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    domain: text("domain").notNull(),
    messageCount: integer("message_count").notNull().default(0),
    distinctRecipients: integer("distinct_recipients").notNull().default(0),
    firstSeenAt: ts("first_seen_at").notNull(),
    lastSeenAt: ts("last_seen_at").notNull(),
    /** Marcado por el admin como proveedor o socio conocido. */
    isTrustedPartner: boolean("is_trusted_partner").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.tenantId, t.domain] })],
);

/** Inicios de sesión (Entra sign-in logs / Google login audit), para detectar compromiso de cuenta. */
export const signInEvents = pgTable(
  "sign_in_events",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => mailTenants.id, { onDelete: "cascade" }),
    mailboxId: uuid("mailbox_id").references(() => mailboxes.id, {
      onDelete: "cascade",
    }),
    externalEventId: text("external_event_id").notNull(),
    occurredAt: ts("occurred_at").notNull(),
    ipAddress: inet("ip_address"),
    countryCode: text("country_code"),
    city: text("city"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    userAgent: text("user_agent"),
    appName: text("app_name"),
    success: boolean("success").notNull(),
    /** Calculado al ingerir: "impossible_travel", "new_country", "legacy_auth"... */
    riskFlags: text("risk_flags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
  },
  (t) => [
    uniqueIndex("sign_in_events_external_uq").on(t.tenantId, t.externalEventId),
    index("sign_in_events_mailbox_time_idx").on(t.mailboxId, t.occurredAt),
  ],
);

/** Reglas de bandeja creadas o modificadas: reenviar todo a una dirección externa es una señal clásica de compromiso. */
export const mailboxRuleChanges = pgTable(
  "mailbox_rule_changes",
  {
    id: uuid("id").primaryKey().$defaultFn(v7),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    externalRuleId: text("external_rule_id").notNull(),
    changeType: mailboxRuleChangeType("change_type").notNull(),
    ruleName: text("rule_name"),
    forwardsTo: text("forwards_to").array(),
    forwardsExternally: boolean("forwards_externally").notNull().default(false),
    deletesMessages: boolean("deletes_messages").notNull().default(false),
    definition: jsonb("definition").$type<Record<string, unknown>>(),
    detectedAt: ts("detected_at").notNull().defaultNow(),
  },
  (t) => [
    index("mailbox_rule_changes_mailbox_idx").on(t.mailboxId, t.detectedAt),
  ],
);

