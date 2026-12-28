# Database

This project connects to a PostgresQL database using the drizzle orm, making the configuration and set up for the schema, client and implementation of adapters in its own package.

## Package

The configuration and code related with the database connection its located on the package @aegis/db on the folder `/packages/db` where is stored the schema, the migrations and the implementation for the ddd adapters.

## Schema

We are using the folder schema approach of drizzle on the folder `/packages/db/src/schema`. Each domain have his own schema file where its the definition for the tables and the relations for that domain or aggregate, the enums for the whole schema have its own file and helpers like the common columns have its own file too.

### Table example

```typescript
export const user = pgTable("user", {
  id: uuid("id").primaryKey().$defaultFn(v7),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});
```

### Enum Example

```typescript
export const mailProvider = pgEnum("mail_provider", ["microsoft", "google"]);
```

### Relation example

```typescript
export const authRelations = defineRelationsPart({ user, session, account, verification }, (r) => ({
  user: {
    sessions: r.many.session({
      from: r.user.id,
      to: r.session.userId,
    }),
    accounts: r.many.account({
      from: r.user.id,
      to: r.account.userId,
    }),
  },
  session: {
    user: r.one.user({
      from: r.session.userId,
      to: r.user.id,
    }),
  },
  account: {
    user: r.one.user({
      from: r.account.userId,
      to: r.user.id,
    }),
  },
}));
```

## Entity-Relationship Diagram (ERD)

Generated from `/packages/db/src/schema` (**43 tables**, **73 foreign key relationships**). Enum types are defined in `/packages/db/src/schema/enums.ts`.

Cardinality notation:

- `||--o{` — mandatory parent (`NOT NULL` foreign key), zero or more child rows
- `|o--o{` — optional parent (nullable foreign key), zero or more child rows

### Full Schema Overview

```mermaid
erDiagram
  %% Standalone tables
  verification
  threat_indicators
  domain_event_outbox

  %% Auth (auth.ts)
  user ||--o{ session : "has"
  user ||--o{ account : "has"
  user ||--o{ member : "belongs_as"
  user ||--o{ invitation : "invites"
  organization ||--o{ member : "has"
  organization ||--o{ invitation : "has"

  %% Mail Tenants & Risk (mail-tenants.ts)
  organization ||--o{ mail_tenants : "owns"
  user |o--o{ mail_tenants : "connected_by"
  mail_tenants ||--o{ mailboxes : "contains"
  mailboxes ||--o{ mailbox_risk_snapshots : "tracked_by"

  %% Sync & Push Subscriptions (sync.ts)
  mail_tenants ||--o{ provider_subscriptions : "owns"
  mailboxes ||--o{ provider_subscriptions : "watched_by"
  provider_subscriptions ||--o{ subscription_events : "logs"
  mailboxes ||--o{ mailbox_sync_cursors : "tracks"

  %% Messages (messages.ts)
  mail_tenants ||--o{ messages : "owns"
  mailboxes ||--o{ messages : "contains"
  simulation_targets |o--o{ messages : "sent_as"
  messages ||--o{ message_recipients : "has"
  messages ||--o{ message_urls : "contains"
  messages ||--o{ message_attachments : "contains"

  %% Detection & Threat Intel (detection.ts)
  mail_tenants |o--o{ detection_rules : "defines"
  user |o--o{ detection_rules : "created_by"
  messages ||--o{ message_analyses : "analyzed_by"
  message_analyses ||--o{ llm_classifications : "classified_by"
  message_analyses ||--o{ detection_signals : "produces"
  detection_rules |o--o{ detection_signals : "triggers"
  mail_tenants ||--o{ sender_lists : "configures"
  user |o--o{ sender_lists : "created_by"

  %% Baselines & Account Security (baselines.ts)
  mailboxes ||--o{ sender_relationships : "has"
  mail_tenants ||--o{ tenant_sender_domains : "aggregates"
  mail_tenants ||--o{ sign_in_events : "logs"
  mailboxes |o--o{ sign_in_events : "associated_with"
  mailboxes ||--o{ mailbox_rule_changes : "records"

  %% Incidents & Remediation (incidents.ts)
  mail_tenants ||--o{ incidents : "owns"
  user |o--o{ incidents : "assigned_to"
  incidents ||--o{ incident_messages : "groups"
  messages ||--o{ incident_messages : "linked_in"
  mail_tenants ||--o{ response_policies : "defines"
  user |o--o{ response_policies : "created_by"
  mail_tenants ||--o{ remediation_actions : "owns"
  incidents |o--o{ remediation_actions : "triggers"
  messages ||--o{ remediation_actions : "targets"
  response_policies |o--o{ remediation_actions : "originates"
  user |o--o{ remediation_actions : "requested_by"
  user |o--o{ remediation_actions : "decided_by"
  incidents ||--o{ incident_events : "logs"
  user |o--o{ incident_events : "actor"
  mail_tenants ||--o{ user_reports : "owns"
  messages ||--o{ user_reports : "reported_in"
  mailboxes ||--o{ user_reports : "reported_by"
  user |o--o{ user_reports : "reviewed_by"

  %% Notifications (notifications.ts)
  organization ||--o{ notification_channels : "configures"
  user |o--o{ notification_channels : "created_by"
  organization ||--o{ notifications : "owns"
  notification_channels |o--o{ notifications : "sent_via"
  incidents |o--o{ notifications : "about"
  remediation_actions |o--o{ notifications : "about"

  %% Simulations & Training (training.ts)
  organization |o--o{ simulation_templates : "owns"
  user |o--o{ simulation_templates : "created_by"
  mail_tenants ||--o{ simulation_campaigns : "runs"
  user |o--o{ simulation_campaigns : "created_by"
  simulation_campaigns ||--o{ simulation_targets : "targets"
  mailboxes ||--o{ simulation_targets : "receives"
  simulation_templates ||--o{ simulation_targets : "uses"
  simulation_targets ||--o{ simulation_events : "logs"
  organization |o--o{ training_modules : "owns"
  mail_tenants ||--o{ training_assignments : "owns"
  mailboxes ||--o{ training_assignments : "assigned_to"
  training_modules ||--o{ training_assignments : "assigns"
  simulation_targets |o--o{ training_assignments : "triggered_by"
  user |o--o{ training_assignments : "assigned_by"

  %% Audit (audit.ts)
  organization ||--o{ audit_log : "owns"
  user |o--o{ audit_log : "actor"
```

### Auth (`auth.ts`)

```mermaid
erDiagram
  user {
    uuid id PK
    text name
    text email UK
    boolean email_verified
    text image
    timestamp created_at
    timestamp updated_at
  }

  session {
    uuid id PK
    timestamp expires_at
    text token UK
    timestamp created_at
    timestamp updated_at
    text ip_address
    text user_agent
    uuid user_id FK
    text active_organization_id "no FK constraint"
  }

  account {
    uuid id PK
    text account_id
    text provider_id
    uuid user_id FK
    text access_token
    text refresh_token
    text id_token
    timestamp access_token_expires_at
    timestamp refresh_token_expires_at
    text scope
    text password
    timestamp created_at
    timestamp updated_at
  }

  verification {
    uuid id PK
    text identifier
    text value
    timestamp expires_at
    timestamp created_at
    timestamp updated_at
  }

  organization {
    uuid id PK
    text name
    text slug UK
    text logo
    text metadata
    timestamp created_at
  }

  member {
    uuid id PK
    uuid organization_id FK, UK
    uuid user_id FK, UK
    text role
    timestamp created_at
  }

  invitation {
    uuid id PK
    uuid organization_id FK
    text email
    text role
    text status
    timestamp expires_at
    timestamp created_at
    uuid inviter_id FK
  }

  user ||--o{ session : "has"
  user ||--o{ account : "has"
  user ||--o{ member : "belongs_as"
  user ||--o{ invitation : "invites"
  organization ||--o{ member : "has"
  organization ||--o{ invitation : "has"
```

### Mail Tenants & Sync (`mail-tenants.ts`, `sync.ts`)

```mermaid
erDiagram
  organization {
    uuid id PK
  }

  user {
    uuid id PK
  }

  mail_tenants {
    uuid id PK
    uuid organization_id FK
    mail_provider provider UK
    text external_tenant_id UK
    text display_name
    text primary_domain
    text verified_domains "text array"
    tenant_status status
    uuid connected_by_user_id FK "nullable"
    timestamptz connected_at
    timestamptz disconnected_at
    timestamptz last_error_at
    text last_error
    jsonb settings
    timestamptz created_at
    timestamptz updated_at
  }

  mailboxes {
    uuid id PK
    uuid tenant_id FK, UK
    text external_user_id UK
    text email
    text display_name
    text job_title
    text department
    boolean is_vip
    mailbox_status status
    real risk_score
    timestamptz risk_score_updated_at
    timestamptz created_at
    timestamptz updated_at
  }

  mailbox_risk_snapshots {
    uuid id PK
    uuid mailbox_id FK
    real score
    jsonb factors
    text model_version
    integer window_days
    timestamptz computed_at
  }

  provider_subscriptions {
    uuid id PK
    uuid tenant_id FK
    uuid mailbox_id FK
    text external_subscription_id UK
    text resource
    text client_state_hash
    timestamptz expires_at
    subscription_status status
    timestamptz last_renewed_at
    timestamptz last_notification_at
    integer consecutive_failures
    text last_error
    timestamptz created_at
    timestamptz updated_at
  }

  subscription_events {
    uuid id PK
    uuid subscription_id FK
    lifecycle_event_type type
    jsonb details
    timestamptz occurred_at
  }

  mailbox_sync_cursors {
    uuid id PK
    uuid mailbox_id FK
    text folder
    text cursor
    timestamptz last_synced_at
    integer last_sync_recovered_count
    timestamptz created_at
    timestamptz updated_at
  }

  organization ||--o{ mail_tenants : "owns"
  user |o--o{ mail_tenants : "connected_by"
  mail_tenants ||--o{ mailboxes : "contains"
  mailboxes ||--o{ mailbox_risk_snapshots : "tracked_by"
  mail_tenants ||--o{ provider_subscriptions : "owns"
  mailboxes ||--o{ provider_subscriptions : "watched_by"
  provider_subscriptions ||--o{ subscription_events : "logs"
  mailboxes ||--o{ mailbox_sync_cursors : "tracks"
```

### Messages (`messages.ts`)

```mermaid
erDiagram
  mail_tenants {
    uuid id PK
  }

  mailboxes {
    uuid id PK
  }

  simulation_targets {
    uuid id PK
  }

  messages {
    uuid id PK
    uuid tenant_id FK
    uuid mailbox_id FK, UK
    text external_message_id UK
    text internet_message_id
    text conversation_id
    text folder
    message_direction direction
    text subject
    text from_address
    text from_name
    text from_domain
    text sender_address
    text reply_to_address
    text return_path
    inet originating_ip
    auth_result spf
    auth_result dkim
    auth_result dmarc
    timestamptz sent_at
    timestamptz received_at
    integer size_bytes
    boolean has_attachments
    text body_sha256
    jsonb headers
    analysis_status analysis_status
    real risk_score
    verdict verdict
    message_category category
    uuid simulation_target_id FK "nullable"
    boolean is_quarantined
    timestamptz retain_until
    timestamptz created_at
    timestamptz updated_at
  }

  message_recipients {
    uuid message_id PK, FK
    recipient_type type PK
    text address PK
    text name
    boolean is_external
  }

  message_urls {
    uuid id PK
    uuid message_id FK
    text url
    text domain
    text display_text
    text final_url
    jsonb redirect_chain
    integer domain_age_days
    verdict verdict
    timestamptz checked_at
  }

  message_attachments {
    uuid id PK
    uuid message_id FK
    text external_attachment_id
    text filename
    text declared_content_type
    text detected_content_type
    integer size_bytes
    text sha256
    boolean has_macros
    boolean is_encrypted
    verdict verdict
    timestamptz checked_at
  }

  mail_tenants ||--o{ messages : "owns"
  mailboxes ||--o{ messages : "contains"
  simulation_targets |o--o{ messages : "sent_as"
  messages ||--o{ message_recipients : "has"
  messages ||--o{ message_urls : "contains"
  messages ||--o{ message_attachments : "contains"
```

### Detection & Threat Intelligence (`detection.ts`)

```mermaid
erDiagram
  mail_tenants {
    uuid id PK
  }

  user {
    uuid id PK
  }

  messages {
    uuid id PK
  }

  detection_rules {
    uuid id PK
    uuid tenant_id FK "nullable = global"
    text name
    text description
    boolean enabled
    jsonb conditions
    real weight
    severity severity
    threat_type threat_type
    integer version
    uuid created_by_user_id FK "nullable"
    timestamptz created_at
    timestamptz updated_at
  }

  message_analyses {
    uuid id PK
    uuid message_id FK
    text pipeline_version
    analysis_status status
    real risk_score
    verdict verdict
    threat_type threat_type
    message_category category
    pipeline_stage stopped_at_stage
    text stop_reason
    timestamptz started_at
    timestamptz completed_at
    text error
  }

  llm_classifications {
    uuid id PK
    uuid analysis_id FK
    text provider
    text model
    text prompt_version
    verdict verdict
    threat_type threat_type
    message_category category
    real confidence
    text reasoning
    jsonb output
    integer input_tokens
    integer output_tokens
    numeric cost_usd
    integer latency_ms
    timestamptz created_at
  }

  detection_signals {
    uuid id PK
    uuid analysis_id FK
    text analyzer
    text code
    real weight
    severity severity
    text description
    jsonb evidence
    uuid rule_id FK "nullable"
  }

  sender_lists {
    uuid id PK
    uuid tenant_id FK, UK
    list_type list_type UK
    indicator_type indicator_type UK
    text value UK
    text reason
    timestamptz expires_at
    uuid created_by_user_id FK "nullable"
    timestamptz created_at
  }

  threat_indicators {
    uuid id PK
    indicator_type type UK
    text value UK
    text source UK
    severity severity
    threat_type threat_type
    timestamptz first_seen_at
    timestamptz last_seen_at
    timestamptz expires_at
    jsonb metadata
  }

  mail_tenants |o--o{ detection_rules : "defines"
  user |o--o{ detection_rules : "created_by"
  messages ||--o{ message_analyses : "analyzed_by"
  message_analyses ||--o{ llm_classifications : "classified_by"
  message_analyses ||--o{ detection_signals : "produces"
  detection_rules |o--o{ detection_signals : "triggers"
  mail_tenants ||--o{ sender_lists : "configures"
  user |o--o{ sender_lists : "created_by"
```

### Baselines & Account Security (`baselines.ts`)

```mermaid
erDiagram
  mail_tenants {
    uuid id PK
  }

  mailboxes {
    uuid id PK
  }

  sender_relationships {
    uuid mailbox_id PK, FK
    text sender_address PK
    text sender_domain
    integer inbound_count
    integer outbound_count
    timestamptz first_seen_at
    timestamptz last_seen_at
    text known_display_names "text array"
  }

  tenant_sender_domains {
    uuid tenant_id PK, FK
    text domain PK
    integer message_count
    integer distinct_recipients
    timestamptz first_seen_at
    timestamptz last_seen_at
    boolean is_trusted_partner
  }

  sign_in_events {
    uuid id PK
    uuid tenant_id FK, UK
    uuid mailbox_id FK "nullable"
    text external_event_id UK
    timestamptz occurred_at
    inet ip_address
    text country_code
    text city
    double_precision latitude
    double_precision longitude
    text user_agent
    text app_name
    boolean success
    text risk_flags "text array"
  }

  mailbox_rule_changes {
    uuid id PK
    uuid mailbox_id FK
    text external_rule_id
    mailbox_rule_change_type change_type
    text rule_name
    text forwards_to "text array"
    boolean forwards_externally
    boolean deletes_messages
    jsonb definition
    timestamptz detected_at
  }

  mailboxes ||--o{ sender_relationships : "has"
  mail_tenants ||--o{ tenant_sender_domains : "aggregates"
  mail_tenants ||--o{ sign_in_events : "logs"
  mailboxes |o--o{ sign_in_events : "associated_with"
  mailboxes ||--o{ mailbox_rule_changes : "records"
```

### Incidents & Remediation (`incidents.ts`)

```mermaid
erDiagram
  mail_tenants {
    uuid id PK
  }

  mailboxes {
    uuid id PK
  }

  messages {
    uuid id PK
  }

  user {
    uuid id PK
  }

  incidents {
    uuid id PK
    uuid tenant_id FK, UK
    integer number UK
    text title
    threat_type threat_type
    severity severity
    incident_status status
    text grouping_key
    uuid assigned_to_user_id FK "nullable"
    integer affected_mailbox_count
    timestamptz opened_at
    timestamptz acknowledged_at
    timestamptz resolved_at
    text resolution_note
    timestamptz created_at
    timestamptz updated_at
  }

  incident_messages {
    uuid incident_id PK, FK
    uuid message_id PK, FK
    timestamptz added_at
    boolean user_clicked
  }

  response_policies {
    uuid id PK
    uuid tenant_id FK
    text name
    text description
    boolean enabled
    integer priority
    boolean stop_processing
    jsonb conditions
    jsonb actions
    integer version
    uuid created_by_user_id FK "nullable"
    timestamptz created_at
    timestamptz updated_at
  }

  remediation_actions {
    uuid id PK
    uuid tenant_id FK
    uuid incident_id FK "nullable"
    uuid message_id FK
    remediation_action action
    remediation_status status
    uuid policy_id FK "nullable"
    uuid requested_by_user_id FK "nullable"
    uuid decided_by_user_id FK "nullable"
    timestamptz decided_at
    text idempotency_key UK
    integer attempts
    timestamptz requested_at
    timestamptz completed_at
    text error
  }

  incident_events {
    uuid id PK
    uuid incident_id FK
    text type
    uuid actor_user_id FK "nullable"
    jsonb data
    timestamptz occurred_at
  }

  user_reports {
    uuid id PK
    uuid tenant_id FK
    uuid message_id FK, UK
    uuid reported_by_mailbox_id FK, UK
    text comment
    verdict review_verdict
    uuid reviewed_by_user_id FK "nullable"
    timestamptz reviewed_at
    timestamptz reported_at
  }

  mail_tenants ||--o{ incidents : "owns"
  user |o--o{ incidents : "assigned_to"
  incidents ||--o{ incident_messages : "groups"
  messages ||--o{ incident_messages : "linked_in"
  mail_tenants ||--o{ response_policies : "defines"
  user |o--o{ response_policies : "created_by"
  mail_tenants ||--o{ remediation_actions : "owns"
  incidents |o--o{ remediation_actions : "triggers"
  messages ||--o{ remediation_actions : "targets"
  response_policies |o--o{ remediation_actions : "originates"
  user |o--o{ remediation_actions : "requested_by"
  user |o--o{ remediation_actions : "decided_by"
  incidents ||--o{ incident_events : "logs"
  user |o--o{ incident_events : "actor"
  mail_tenants ||--o{ user_reports : "owns"
  messages ||--o{ user_reports : "reported_in"
  mailboxes ||--o{ user_reports : "reported_by"
  user |o--o{ user_reports : "reviewed_by"
```

### Notifications (`notifications.ts`)

```mermaid
erDiagram
  organization {
    uuid id PK
  }

  user {
    uuid id PK
  }

  incidents {
    uuid id PK
  }

  remediation_actions {
    uuid id PK
  }

  notification_channels {
    uuid id PK
    uuid organization_id FK
    notification_channel_type type
    text name
    jsonb config
    boolean enabled
    severity min_severity
    text events "text array"
    uuid created_by_user_id FK "nullable"
    timestamptz created_at
    timestamptz updated_at
  }

  notifications {
    uuid id PK
    uuid organization_id FK
    uuid channel_id FK "nullable"
    text event
    uuid incident_id FK "nullable"
    uuid remediation_action_id FK "nullable"
    jsonb payload
    notification_status status
    integer attempts
    text error
    timestamptz created_at
    timestamptz sent_at
  }

  organization ||--o{ notification_channels : "configures"
  user |o--o{ notification_channels : "created_by"
  organization ||--o{ notifications : "owns"
  notification_channels |o--o{ notifications : "sent_via"
  incidents |o--o{ notifications : "about"
  remediation_actions |o--o{ notifications : "about"
```

### Phishing Simulations & Training (`training.ts`)

```mermaid
erDiagram
  organization {
    uuid id PK
  }

  user {
    uuid id PK
  }

  mail_tenants {
    uuid id PK
  }

  mailboxes {
    uuid id PK
  }

  simulation_templates {
    uuid id PK
    uuid organization_id FK "nullable = global"
    text name
    threat_type threat_type
    simulation_vector vector
    simulation_difficulty difficulty
    text language
    text sender_name
    text sender_address
    text subject
    text body_html
    text landing_page_html
    uuid created_by_user_id FK "nullable"
    timestamptz created_at
    timestamptz updated_at
  }

  simulation_campaigns {
    uuid id PK
    uuid tenant_id FK
    text name
    campaign_status status
    timestamptz scheduled_at
    integer send_window_hours
    timestamptz started_at
    timestamptz completed_at
    uuid created_by_user_id FK "nullable"
    timestamptz created_at
    timestamptz updated_at
  }

  simulation_targets {
    uuid id PK
    uuid campaign_id FK, UK
    uuid mailbox_id FK, UK
    uuid template_id FK
    text tracking_token UK
    simulation_target_status status
    timestamptz scheduled_send_at
    timestamptz sent_at
    timestamptz opened_at
    timestamptz clicked_at
    timestamptz credentials_submitted_at
    timestamptz reported_at
    text error
  }

  simulation_events {
    uuid id PK
    uuid target_id FK
    simulation_event_type type
    inet ip_address
    text user_agent
    jsonb metadata
    timestamptz occurred_at
  }

  training_modules {
    uuid id PK
    uuid organization_id FK "nullable = global"
    text title
    text description
    threat_type threat_types "enum array"
    text language
    integer duration_minutes
    text content_url
    timestamptz created_at
    timestamptz updated_at
  }

  training_assignments {
    uuid id PK
    uuid tenant_id FK
    uuid mailbox_id FK
    uuid module_id FK
    training_assignment_source source
    uuid simulation_target_id FK "nullable"
    training_assignment_status status
    text access_token UK
    uuid assigned_by_user_id FK "nullable"
    timestamptz assigned_at
    timestamptz due_at
    timestamptz started_at
    timestamptz completed_at
    real score
  }

  organization |o--o{ simulation_templates : "owns"
  user |o--o{ simulation_templates : "created_by"
  mail_tenants ||--o{ simulation_campaigns : "runs"
  user |o--o{ simulation_campaigns : "created_by"
  simulation_campaigns ||--o{ simulation_targets : "targets"
  mailboxes ||--o{ simulation_targets : "receives"
  simulation_templates ||--o{ simulation_targets : "uses"
  simulation_targets ||--o{ simulation_events : "logs"
  organization |o--o{ training_modules : "owns"
  mail_tenants ||--o{ training_assignments : "owns"
  mailboxes ||--o{ training_assignments : "assigned_to"
  training_modules ||--o{ training_assignments : "assigns"
  simulation_targets |o--o{ training_assignments : "triggered_by"
  user |o--o{ training_assignments : "assigned_by"
```

### Audit & Domain Event Outbox (`audit.ts`, `outbox.ts`)

```mermaid
erDiagram
  organization {
    uuid id PK
  }

  user {
    uuid id PK
  }

  audit_log {
    uuid id PK
    uuid organization_id FK
    uuid actor_user_id FK "nullable"
    text actor_type
    text action
    text target_type
    text target_id
    inet ip_address
    text user_agent
    jsonb metadata
    timestamptz occurred_at
  }

  domain_event_outbox {
    bigint position PK
    uuid event_id UK
    text event_name
    jsonb payload
    timestamptz occurred_on
    timestamptz created_at
    integer attempts
    text last_error
    timestamptz failed_at
  }

  organization ||--o{ audit_log : "owns"
  user |o--o{ audit_log : "actor"
```

## Migrations

On the folder `/packages/db/src/migrations` are stored all the migrations of the schema that could be applied over the target database.

## Connection

The `/packages/db/src/index.ts` have the connection set up code for initialize the pool to the database and the `/packages/db/drizzle.config.ts` have the drizzle configuration for the cli and the migrations and other actions.

## Implementations

The implementations of the domain contracts like repository or event store are implementations that follow the structure of the Domain Driven Development framework of the project.

