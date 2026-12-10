CREATE TYPE "analysis_status" AS ENUM('pending', 'running', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "auth_result" AS ENUM('pass', 'fail', 'softfail', 'neutral', 'none', 'temperror', 'permerror');--> statement-breakpoint
CREATE TYPE "campaign_status" AS ENUM('draft', 'scheduled', 'running', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "incident_status" AS ENUM('open', 'investigating', 'remediated', 'resolved', 'false_positive');--> statement-breakpoint
CREATE TYPE "indicator_type" AS ENUM('domain', 'url', 'ip', 'sha256', 'email');--> statement-breakpoint
CREATE TYPE "lifecycle_event_type" AS ENUM('reauthorizationRequired', 'subscriptionRemoved', 'missed', 'created', 'renewed', 'renew_failed');--> statement-breakpoint
CREATE TYPE "list_type" AS ENUM('allow', 'block');--> statement-breakpoint
CREATE TYPE "mail_provider" AS ENUM('microsoft', 'google');--> statement-breakpoint
CREATE TYPE "mailbox_rule_change_type" AS ENUM('created', 'updated', 'deleted');--> statement-breakpoint
CREATE TYPE "mailbox_status" AS ENUM('active', 'excluded', 'deleted');--> statement-breakpoint
CREATE TYPE "message_category" AS ENUM('business', 'personal', 'transactional', 'marketing', 'newsletter', 'notification', 'spam', 'simulation', 'unknown');--> statement-breakpoint
CREATE TYPE "message_direction" AS ENUM('inbound', 'outbound', 'internal');--> statement-breakpoint
CREATE TYPE "notification_channel_type" AS ENUM('email', 'teams', 'slack', 'webhook');--> statement-breakpoint
CREATE TYPE "notification_status" AS ENUM('pending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "pipeline_stage" AS ENUM('ingest', 'sender_lists', 'threat_intel', 'authentication', 'heuristics', 'behavior', 'rules', 'llm');--> statement-breakpoint
CREATE TYPE "recipient_type" AS ENUM('to', 'cc', 'bcc');--> statement-breakpoint
CREATE TYPE "remediation_action" AS ENUM('quarantine', 'delete', 'release', 'restore', 'block_sender');--> statement-breakpoint
CREATE TYPE "remediation_status" AS ENUM('awaiting_approval', 'rejected', 'pending', 'in_progress', 'succeeded', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "severity" AS ENUM('info', 'low', 'medium', 'high', 'critical');--> statement-breakpoint
CREATE TYPE "simulation_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "simulation_event_type" AS ENUM('sent', 'delivered', 'opened', 'clicked', 'credentials_submitted', 'attachment_opened', 'replied', 'reported');--> statement-breakpoint
CREATE TYPE "simulation_target_status" AS ENUM('pending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "simulation_vector" AS ENUM('link', 'credential_harvest', 'attachment', 'reply');--> statement-breakpoint
CREATE TYPE "subscription_status" AS ENUM('active', 'renewing', 'failed', 'removed');--> statement-breakpoint
CREATE TYPE "tenant_status" AS ENUM('pending', 'connected', 'syncing', 'disconnected', 'error');--> statement-breakpoint
CREATE TYPE "threat_type" AS ENUM('phishing', 'malware', 'bec', 'vendor_compromise', 'account_takeover', 'lookalike_domain', 'spoofing', 'malicious_oauth_app', 'data_exfiltration', 'other');--> statement-breakpoint
CREATE TYPE "training_assignment_source" AS ENUM('risk_based', 'simulation_failure', 'incident', 'manual');--> statement-breakpoint
CREATE TYPE "training_assignment_status" AS ENUM('assigned', 'in_progress', 'completed', 'overdue', 'cancelled');--> statement-breakpoint
CREATE TYPE "verdict" AS ENUM('clean', 'suspicious', 'malicious', 'spam', 'unknown');--> statement-breakpoint
CREATE TABLE "account" (
	"id" uuid PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invitation" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"inviter_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo" text,
	"metadata" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" uuid PRIMARY KEY,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL UNIQUE,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" uuid NOT NULL,
	"active_organization_id" text
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" uuid PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "domain_event_outbox" (
	"position" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "domain_event_outbox_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"event_id" uuid NOT NULL UNIQUE,
	"event_name" text NOT NULL,
	"payload" jsonb NOT NULL,
	"occurred_on" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"failed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "mail_tenants" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid NOT NULL,
	"provider" "mail_provider" NOT NULL,
	"external_tenant_id" text NOT NULL,
	"display_name" text,
	"primary_domain" text,
	"verified_domains" text[] DEFAULT '{}'::text[] NOT NULL,
	"status" "tenant_status" DEFAULT 'pending'::"tenant_status" NOT NULL,
	"connected_by_user_id" uuid,
	"connected_at" timestamp with time zone,
	"disconnected_at" timestamp with time zone,
	"last_error_at" timestamp with time zone,
	"last_error" text,
	"settings" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mailbox_risk_snapshots" (
	"id" uuid PRIMARY KEY,
	"mailbox_id" uuid NOT NULL,
	"score" real NOT NULL,
	"factors" jsonb NOT NULL,
	"model_version" text NOT NULL,
	"window_days" integer NOT NULL,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mailboxes" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"external_user_id" text NOT NULL,
	"email" text NOT NULL,
	"display_name" text,
	"job_title" text,
	"department" text,
	"is_vip" boolean DEFAULT false NOT NULL,
	"status" "mailbox_status" DEFAULT 'active'::"mailbox_status" NOT NULL,
	"risk_score" real,
	"risk_score_updated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mailbox_sync_cursors" (
	"mailbox_id" uuid,
	"folder" text,
	"cursor" text,
	"last_synced_at" timestamp with time zone,
	"last_sync_recovered_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mailbox_sync_cursors_pkey" PRIMARY KEY("mailbox_id","folder")
);
--> statement-breakpoint
CREATE TABLE "provider_subscriptions" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"mailbox_id" uuid NOT NULL,
	"external_subscription_id" text,
	"resource" text NOT NULL,
	"client_state_hash" text,
	"expires_at" timestamp with time zone NOT NULL,
	"status" "subscription_status" DEFAULT 'active'::"subscription_status" NOT NULL,
	"last_renewed_at" timestamp with time zone,
	"last_notification_at" timestamp with time zone,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_events" (
	"id" uuid PRIMARY KEY,
	"subscription_id" uuid NOT NULL,
	"type" "lifecycle_event_type" NOT NULL,
	"details" jsonb,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_attachments" (
	"id" uuid PRIMARY KEY,
	"message_id" uuid NOT NULL,
	"external_attachment_id" text,
	"filename" text,
	"declared_content_type" text,
	"detected_content_type" text,
	"size_bytes" integer,
	"sha256" text,
	"has_macros" boolean,
	"is_encrypted" boolean,
	"verdict" "verdict" DEFAULT 'unknown'::"verdict" NOT NULL,
	"checked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "message_recipients" (
	"message_id" uuid,
	"type" "recipient_type",
	"address" text,
	"name" text,
	"is_external" boolean NOT NULL,
	CONSTRAINT "message_recipients_pkey" PRIMARY KEY("message_id","type","address")
);
--> statement-breakpoint
CREATE TABLE "message_urls" (
	"id" uuid PRIMARY KEY,
	"message_id" uuid NOT NULL,
	"url" text NOT NULL,
	"domain" text NOT NULL,
	"display_text" text,
	"final_url" text,
	"redirect_chain" jsonb,
	"domain_age_days" integer,
	"verdict" "verdict" DEFAULT 'unknown'::"verdict" NOT NULL,
	"checked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"mailbox_id" uuid NOT NULL,
	"external_message_id" text NOT NULL,
	"internet_message_id" text,
	"conversation_id" text,
	"folder" text,
	"direction" "message_direction" NOT NULL,
	"subject" text,
	"from_address" text,
	"from_name" text,
	"from_domain" text,
	"sender_address" text,
	"reply_to_address" text,
	"return_path" text,
	"originating_ip" inet,
	"spf" "auth_result",
	"dkim" "auth_result",
	"dmarc" "auth_result",
	"sent_at" timestamp with time zone,
	"received_at" timestamp with time zone NOT NULL,
	"size_bytes" integer,
	"has_attachments" boolean DEFAULT false NOT NULL,
	"body_sha256" text,
	"headers" jsonb,
	"analysis_status" "analysis_status" DEFAULT 'pending'::"analysis_status" NOT NULL,
	"risk_score" real,
	"verdict" "verdict",
	"category" "message_category",
	"simulation_target_id" uuid,
	"is_quarantined" boolean DEFAULT false NOT NULL,
	"retain_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "detection_rules" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid,
	"name" text NOT NULL,
	"description" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"conditions" jsonb NOT NULL,
	"weight" real NOT NULL,
	"severity" "severity" NOT NULL,
	"threat_type" "threat_type",
	"version" integer DEFAULT 1 NOT NULL,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "detection_signals" (
	"id" uuid PRIMARY KEY,
	"analysis_id" uuid NOT NULL,
	"analyzer" text NOT NULL,
	"code" text NOT NULL,
	"weight" real NOT NULL,
	"severity" "severity" NOT NULL,
	"description" text NOT NULL,
	"evidence" jsonb,
	"rule_id" uuid
);
--> statement-breakpoint
CREATE TABLE "llm_classifications" (
	"id" uuid PRIMARY KEY,
	"analysis_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"verdict" "verdict" NOT NULL,
	"threat_type" "threat_type",
	"category" "message_category",
	"confidence" real,
	"reasoning" text,
	"output" jsonb,
	"input_tokens" integer,
	"output_tokens" integer,
	"cost_usd" numeric(12,6),
	"latency_ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_analyses" (
	"id" uuid PRIMARY KEY,
	"message_id" uuid NOT NULL,
	"pipeline_version" text NOT NULL,
	"status" "analysis_status" DEFAULT 'pending'::"analysis_status" NOT NULL,
	"risk_score" real,
	"verdict" "verdict",
	"threat_type" "threat_type",
	"category" "message_category",
	"stopped_at_stage" "pipeline_stage",
	"stop_reason" text,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "sender_lists" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"list_type" "list_type" NOT NULL,
	"indicator_type" "indicator_type" NOT NULL,
	"value" text NOT NULL,
	"reason" text,
	"expires_at" timestamp with time zone,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "threat_indicators" (
	"id" uuid PRIMARY KEY,
	"type" "indicator_type" NOT NULL,
	"value" text NOT NULL,
	"source" text NOT NULL,
	"severity" "severity" NOT NULL,
	"threat_type" "threat_type",
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	"metadata" jsonb
);
--> statement-breakpoint
CREATE TABLE "mailbox_rule_changes" (
	"id" uuid PRIMARY KEY,
	"mailbox_id" uuid NOT NULL,
	"external_rule_id" text NOT NULL,
	"change_type" "mailbox_rule_change_type" NOT NULL,
	"rule_name" text,
	"forwards_to" text[],
	"forwards_externally" boolean DEFAULT false NOT NULL,
	"deletes_messages" boolean DEFAULT false NOT NULL,
	"definition" jsonb,
	"detected_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sender_relationships" (
	"mailbox_id" uuid,
	"sender_address" text,
	"sender_domain" text NOT NULL,
	"inbound_count" integer DEFAULT 0 NOT NULL,
	"outbound_count" integer DEFAULT 0 NOT NULL,
	"first_seen_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"known_display_names" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "sender_relationships_pkey" PRIMARY KEY("mailbox_id","sender_address")
);
--> statement-breakpoint
CREATE TABLE "sign_in_events" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"mailbox_id" uuid,
	"external_event_id" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"ip_address" inet,
	"country_code" text,
	"city" text,
	"latitude" double precision,
	"longitude" double precision,
	"user_agent" text,
	"app_name" text,
	"success" boolean NOT NULL,
	"risk_flags" text[] DEFAULT '{}'::text[] NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_sender_domains" (
	"tenant_id" uuid,
	"domain" text,
	"message_count" integer DEFAULT 0 NOT NULL,
	"distinct_recipients" integer DEFAULT 0 NOT NULL,
	"first_seen_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"is_trusted_partner" boolean DEFAULT false NOT NULL,
	CONSTRAINT "tenant_sender_domains_pkey" PRIMARY KEY("tenant_id","domain")
);
--> statement-breakpoint
CREATE TABLE "incident_events" (
	"id" uuid PRIMARY KEY,
	"incident_id" uuid NOT NULL,
	"type" text NOT NULL,
	"actor_user_id" uuid,
	"data" jsonb,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "incident_messages" (
	"incident_id" uuid,
	"message_id" uuid,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_clicked" boolean,
	CONSTRAINT "incident_messages_pkey" PRIMARY KEY("incident_id","message_id")
);
--> statement-breakpoint
CREATE TABLE "incidents" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"threat_type" "threat_type" NOT NULL,
	"severity" "severity" NOT NULL,
	"status" "incident_status" DEFAULT 'open'::"incident_status" NOT NULL,
	"grouping_key" text,
	"assigned_to_user_id" uuid,
	"affected_mailbox_count" integer DEFAULT 0 NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"acknowledged_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	"resolution_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "remediation_actions" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"incident_id" uuid,
	"message_id" uuid NOT NULL,
	"action" "remediation_action" NOT NULL,
	"status" "remediation_status" DEFAULT 'pending'::"remediation_status" NOT NULL,
	"policy_id" uuid,
	"requested_by_user_id" uuid,
	"decided_by_user_id" uuid,
	"decided_at" timestamp with time zone,
	"idempotency_key" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "response_policies" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"priority" integer DEFAULT 100 NOT NULL,
	"stop_processing" boolean DEFAULT true NOT NULL,
	"conditions" jsonb NOT NULL,
	"actions" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_reports" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"message_id" uuid NOT NULL,
	"reported_by_mailbox_id" uuid NOT NULL,
	"comment" text,
	"review_verdict" "verdict",
	"reviewed_by_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"reported_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_channels" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid NOT NULL,
	"type" "notification_channel_type" NOT NULL,
	"name" text NOT NULL,
	"config" jsonb NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"min_severity" "severity" DEFAULT 'medium'::"severity" NOT NULL,
	"events" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid NOT NULL,
	"channel_id" uuid,
	"event" text NOT NULL,
	"incident_id" uuid,
	"remediation_action_id" uuid,
	"payload" jsonb NOT NULL,
	"status" "notification_status" DEFAULT 'pending'::"notification_status" NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "simulation_campaigns" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"status" "campaign_status" DEFAULT 'draft'::"campaign_status" NOT NULL,
	"scheduled_at" timestamp with time zone,
	"send_window_hours" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "simulation_events" (
	"id" uuid PRIMARY KEY,
	"target_id" uuid NOT NULL,
	"type" "simulation_event_type" NOT NULL,
	"ip_address" inet,
	"user_agent" text,
	"metadata" jsonb,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "simulation_targets" (
	"id" uuid PRIMARY KEY,
	"campaign_id" uuid NOT NULL,
	"mailbox_id" uuid NOT NULL,
	"template_id" uuid NOT NULL,
	"tracking_token" text NOT NULL,
	"status" "simulation_target_status" DEFAULT 'pending'::"simulation_target_status" NOT NULL,
	"scheduled_send_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"opened_at" timestamp with time zone,
	"clicked_at" timestamp with time zone,
	"credentials_submitted_at" timestamp with time zone,
	"reported_at" timestamp with time zone,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "simulation_templates" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid,
	"name" text NOT NULL,
	"threat_type" "threat_type" NOT NULL,
	"vector" "simulation_vector" NOT NULL,
	"difficulty" "simulation_difficulty" NOT NULL,
	"language" text DEFAULT 'es' NOT NULL,
	"sender_name" text NOT NULL,
	"sender_address" text NOT NULL,
	"subject" text NOT NULL,
	"body_html" text NOT NULL,
	"landing_page_html" text,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "training_assignments" (
	"id" uuid PRIMARY KEY,
	"tenant_id" uuid NOT NULL,
	"mailbox_id" uuid NOT NULL,
	"module_id" uuid NOT NULL,
	"source" "training_assignment_source" NOT NULL,
	"simulation_target_id" uuid,
	"status" "training_assignment_status" DEFAULT 'assigned'::"training_assignment_status" NOT NULL,
	"access_token" text NOT NULL,
	"assigned_by_user_id" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_at" timestamp with time zone,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"score" real
);
--> statement-breakpoint
CREATE TABLE "training_modules" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid,
	"title" text NOT NULL,
	"description" text,
	"threat_types" "threat_type"[] DEFAULT '{}'::"threat_type"[] NOT NULL,
	"language" text DEFAULT 'es' NOT NULL,
	"duration_minutes" integer,
	"content_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY,
	"organization_id" uuid NOT NULL,
	"actor_user_id" uuid,
	"actor_type" text DEFAULT 'user' NOT NULL,
	"action" text NOT NULL,
	"target_type" text,
	"target_id" text,
	"ip_address" inet,
	"user_agent" text,
	"metadata" jsonb,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" ("user_id");--> statement-breakpoint
CREATE INDEX "invitation_organizationId_idx" ON "invitation" ("organization_id");--> statement-breakpoint
CREATE INDEX "invitation_email_idx" ON "invitation" ("email");--> statement-breakpoint
CREATE INDEX "member_organizationId_idx" ON "member" ("organization_id");--> statement-breakpoint
CREATE INDEX "member_userId_idx" ON "member" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "member_organizationId_userId_uidx" ON "member" ("organization_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_slug_uidx" ON "organization" ("slug");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier");--> statement-breakpoint
CREATE INDEX "domain_event_outbox_failed_at_idx" ON "domain_event_outbox" ("failed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "mail_tenants_provider_external_uq" ON "mail_tenants" ("provider","external_tenant_id");--> statement-breakpoint
CREATE INDEX "mail_tenants_org_idx" ON "mail_tenants" ("organization_id");--> statement-breakpoint
CREATE INDEX "mailbox_risk_snapshots_mailbox_time_idx" ON "mailbox_risk_snapshots" ("mailbox_id","computed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "mailboxes_tenant_external_uq" ON "mailboxes" ("tenant_id","external_user_id");--> statement-breakpoint
CREATE INDEX "mailboxes_tenant_email_idx" ON "mailboxes" ("tenant_id","email");--> statement-breakpoint
CREATE INDEX "mailboxes_tenant_risk_idx" ON "mailboxes" ("tenant_id","risk_score");--> statement-breakpoint
CREATE UNIQUE INDEX "provider_subscriptions_external_uq" ON "provider_subscriptions" ("external_subscription_id");--> statement-breakpoint
CREATE INDEX "provider_subscriptions_mailbox_idx" ON "provider_subscriptions" ("mailbox_id");--> statement-breakpoint
CREATE INDEX "provider_subscriptions_due_idx" ON "provider_subscriptions" ("expires_at") WHERE "status" = 'active';--> statement-breakpoint
CREATE INDEX "subscription_events_sub_time_idx" ON "subscription_events" ("subscription_id","occurred_at");--> statement-breakpoint
CREATE INDEX "message_attachments_message_idx" ON "message_attachments" ("message_id");--> statement-breakpoint
CREATE INDEX "message_attachments_sha256_idx" ON "message_attachments" ("sha256");--> statement-breakpoint
CREATE INDEX "message_recipients_address_idx" ON "message_recipients" ("address");--> statement-breakpoint
CREATE INDEX "message_urls_message_idx" ON "message_urls" ("message_id");--> statement-breakpoint
CREATE INDEX "message_urls_domain_idx" ON "message_urls" ("domain");--> statement-breakpoint
CREATE UNIQUE INDEX "messages_mailbox_external_uq" ON "messages" ("mailbox_id","external_message_id");--> statement-breakpoint
CREATE INDEX "messages_tenant_received_idx" ON "messages" ("tenant_id","received_at");--> statement-breakpoint
CREATE INDEX "messages_internet_id_idx" ON "messages" ("tenant_id","internet_message_id");--> statement-breakpoint
CREATE INDEX "messages_from_domain_idx" ON "messages" ("tenant_id","from_domain");--> statement-breakpoint
CREATE INDEX "messages_body_hash_idx" ON "messages" ("tenant_id","body_sha256");--> statement-breakpoint
CREATE INDEX "messages_flagged_idx" ON "messages" ("tenant_id","received_at") WHERE "verdict" in ('suspicious', 'malicious');--> statement-breakpoint
CREATE INDEX "messages_tenant_category_idx" ON "messages" ("tenant_id","category");--> statement-breakpoint
CREATE INDEX "messages_simulation_target_idx" ON "messages" ("simulation_target_id") WHERE "simulation_target_id" is not null;--> statement-breakpoint
CREATE INDEX "messages_retention_idx" ON "messages" ("retain_until") WHERE "retain_until" is not null;--> statement-breakpoint
CREATE INDEX "detection_rules_tenant_idx" ON "detection_rules" ("tenant_id","enabled");--> statement-breakpoint
CREATE INDEX "detection_signals_analysis_idx" ON "detection_signals" ("analysis_id");--> statement-breakpoint
CREATE INDEX "detection_signals_code_idx" ON "detection_signals" ("code");--> statement-breakpoint
CREATE INDEX "llm_classifications_analysis_idx" ON "llm_classifications" ("analysis_id");--> statement-breakpoint
CREATE INDEX "llm_classifications_model_time_idx" ON "llm_classifications" ("model","created_at");--> statement-breakpoint
CREATE INDEX "message_analyses_message_idx" ON "message_analyses" ("message_id","started_at");--> statement-breakpoint
CREATE INDEX "message_analyses_stage_idx" ON "message_analyses" ("stopped_at_stage","completed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sender_lists_uq" ON "sender_lists" ("tenant_id","list_type","indicator_type","value");--> statement-breakpoint
CREATE UNIQUE INDEX "threat_indicators_uq" ON "threat_indicators" ("type","value","source");--> statement-breakpoint
CREATE INDEX "threat_indicators_lookup_idx" ON "threat_indicators" ("type","value");--> statement-breakpoint
CREATE INDEX "threat_indicators_expiry_idx" ON "threat_indicators" ("expires_at");--> statement-breakpoint
CREATE INDEX "mailbox_rule_changes_mailbox_idx" ON "mailbox_rule_changes" ("mailbox_id","detected_at");--> statement-breakpoint
CREATE INDEX "sender_relationships_domain_idx" ON "sender_relationships" ("sender_domain");--> statement-breakpoint
CREATE UNIQUE INDEX "sign_in_events_external_uq" ON "sign_in_events" ("tenant_id","external_event_id");--> statement-breakpoint
CREATE INDEX "sign_in_events_mailbox_time_idx" ON "sign_in_events" ("mailbox_id","occurred_at");--> statement-breakpoint
CREATE INDEX "incident_events_incident_time_idx" ON "incident_events" ("incident_id","occurred_at");--> statement-breakpoint
CREATE INDEX "incident_messages_message_idx" ON "incident_messages" ("message_id");--> statement-breakpoint
CREATE UNIQUE INDEX "incidents_tenant_number_uq" ON "incidents" ("tenant_id","number");--> statement-breakpoint
CREATE INDEX "incidents_tenant_status_idx" ON "incidents" ("tenant_id","status","opened_at");--> statement-breakpoint
CREATE UNIQUE INDEX "incidents_open_grouping_uq" ON "incidents" ("tenant_id","grouping_key") WHERE "status" in ('open', 'investigating');--> statement-breakpoint
CREATE UNIQUE INDEX "remediation_actions_idempotency_uq" ON "remediation_actions" ("idempotency_key");--> statement-breakpoint
CREATE INDEX "remediation_actions_incident_idx" ON "remediation_actions" ("incident_id");--> statement-breakpoint
CREATE INDEX "remediation_actions_message_idx" ON "remediation_actions" ("message_id");--> statement-breakpoint
CREATE INDEX "remediation_actions_pending_idx" ON "remediation_actions" ("requested_at") WHERE "status" in ('pending', 'in_progress');--> statement-breakpoint
CREATE INDEX "remediation_actions_approval_idx" ON "remediation_actions" ("tenant_id","requested_at") WHERE "status" = 'awaiting_approval';--> statement-breakpoint
CREATE INDEX "response_policies_tenant_idx" ON "response_policies" ("tenant_id","enabled","priority");--> statement-breakpoint
CREATE UNIQUE INDEX "user_reports_message_reporter_uq" ON "user_reports" ("message_id","reported_by_mailbox_id");--> statement-breakpoint
CREATE INDEX "user_reports_tenant_pending_idx" ON "user_reports" ("tenant_id","reported_at") WHERE "reviewed_at" is null;--> statement-breakpoint
CREATE INDEX "notification_channels_org_idx" ON "notification_channels" ("organization_id");--> statement-breakpoint
CREATE INDEX "notifications_org_time_idx" ON "notifications" ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_incident_idx" ON "notifications" ("incident_id");--> statement-breakpoint
CREATE INDEX "notifications_pending_idx" ON "notifications" ("created_at") WHERE "status" = 'pending';--> statement-breakpoint
CREATE INDEX "simulation_campaigns_tenant_status_idx" ON "simulation_campaigns" ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "simulation_events_target_time_idx" ON "simulation_events" ("target_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "simulation_targets_campaign_mailbox_uq" ON "simulation_targets" ("campaign_id","mailbox_id");--> statement-breakpoint
CREATE UNIQUE INDEX "simulation_targets_token_uq" ON "simulation_targets" ("tracking_token");--> statement-breakpoint
CREATE INDEX "simulation_targets_mailbox_idx" ON "simulation_targets" ("mailbox_id");--> statement-breakpoint
CREATE INDEX "simulation_targets_due_idx" ON "simulation_targets" ("scheduled_send_at") WHERE "status" = 'pending';--> statement-breakpoint
CREATE INDEX "simulation_templates_org_idx" ON "simulation_templates" ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "training_assignments_token_uq" ON "training_assignments" ("access_token");--> statement-breakpoint
CREATE INDEX "training_assignments_mailbox_idx" ON "training_assignments" ("mailbox_id","status");--> statement-breakpoint
CREATE INDEX "training_assignments_tenant_status_idx" ON "training_assignments" ("tenant_id","status","due_at");--> statement-breakpoint
CREATE INDEX "training_modules_org_idx" ON "training_modules" ("organization_id");--> statement-breakpoint
CREATE INDEX "audit_log_org_time_idx" ON "audit_log" ("organization_id","occurred_at");--> statement-breakpoint
CREATE INDEX "audit_log_target_idx" ON "audit_log" ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "audit_log_actor_idx" ON "audit_log" ("actor_user_id","occurred_at");--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_inviter_id_user_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mail_tenants" ADD CONSTRAINT "mail_tenants_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mail_tenants" ADD CONSTRAINT "mail_tenants_connected_by_user_id_user_id_fkey" FOREIGN KEY ("connected_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "mailbox_risk_snapshots" ADD CONSTRAINT "mailbox_risk_snapshots_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mailboxes" ADD CONSTRAINT "mailboxes_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mailbox_sync_cursors" ADD CONSTRAINT "mailbox_sync_cursors_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "provider_subscriptions" ADD CONSTRAINT "provider_subscriptions_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "provider_subscriptions" ADD CONSTRAINT "provider_subscriptions_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "subscription_events" ADD CONSTRAINT "subscription_events_whT6VoqIBr64_fkey" FOREIGN KEY ("subscription_id") REFERENCES "provider_subscriptions"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_recipients" ADD CONSTRAINT "message_recipients_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_urls" ADD CONSTRAINT "message_urls_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_simulation_target_id_simulation_targets_id_fkey" FOREIGN KEY ("simulation_target_id") REFERENCES "simulation_targets"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "detection_rules" ADD CONSTRAINT "detection_rules_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "detection_rules" ADD CONSTRAINT "detection_rules_created_by_user_id_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "detection_signals" ADD CONSTRAINT "detection_signals_analysis_id_message_analyses_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "message_analyses"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "detection_signals" ADD CONSTRAINT "detection_signals_rule_id_detection_rules_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "detection_rules"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "llm_classifications" ADD CONSTRAINT "llm_classifications_analysis_id_message_analyses_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "message_analyses"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_analyses" ADD CONSTRAINT "message_analyses_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sender_lists" ADD CONSTRAINT "sender_lists_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sender_lists" ADD CONSTRAINT "sender_lists_created_by_user_id_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "mailbox_rule_changes" ADD CONSTRAINT "mailbox_rule_changes_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sender_relationships" ADD CONSTRAINT "sender_relationships_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sign_in_events" ADD CONSTRAINT "sign_in_events_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "sign_in_events" ADD CONSTRAINT "sign_in_events_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "tenant_sender_domains" ADD CONSTRAINT "tenant_sender_domains_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "incident_events" ADD CONSTRAINT "incident_events_incident_id_incidents_id_fkey" FOREIGN KEY ("incident_id") REFERENCES "incidents"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "incident_events" ADD CONSTRAINT "incident_events_actor_user_id_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "incident_messages" ADD CONSTRAINT "incident_messages_incident_id_incidents_id_fkey" FOREIGN KEY ("incident_id") REFERENCES "incidents"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "incident_messages" ADD CONSTRAINT "incident_messages_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_assigned_to_user_id_user_id_fkey" FOREIGN KEY ("assigned_to_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "remediation_actions" ADD CONSTRAINT "remediation_actions_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "remediation_actions" ADD CONSTRAINT "remediation_actions_incident_id_incidents_id_fkey" FOREIGN KEY ("incident_id") REFERENCES "incidents"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "remediation_actions" ADD CONSTRAINT "remediation_actions_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "remediation_actions" ADD CONSTRAINT "remediation_actions_policy_id_response_policies_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "response_policies"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "remediation_actions" ADD CONSTRAINT "remediation_actions_requested_by_user_id_user_id_fkey" FOREIGN KEY ("requested_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "remediation_actions" ADD CONSTRAINT "remediation_actions_decided_by_user_id_user_id_fkey" FOREIGN KEY ("decided_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "response_policies" ADD CONSTRAINT "response_policies_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "response_policies" ADD CONSTRAINT "response_policies_created_by_user_id_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "user_reports" ADD CONSTRAINT "user_reports_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_reports" ADD CONSTRAINT "user_reports_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_reports" ADD CONSTRAINT "user_reports_reported_by_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("reported_by_mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_reports" ADD CONSTRAINT "user_reports_reviewed_by_user_id_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "notification_channels" ADD CONSTRAINT "notification_channels_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notification_channels" ADD CONSTRAINT "notification_channels_created_by_user_id_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_channel_id_notification_channels_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "notification_channels"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_incident_id_incidents_id_fkey" FOREIGN KEY ("incident_id") REFERENCES "incidents"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_remediation_action_id_remediation_actions_id_fkey" FOREIGN KEY ("remediation_action_id") REFERENCES "remediation_actions"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "simulation_campaigns" ADD CONSTRAINT "simulation_campaigns_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "simulation_campaigns" ADD CONSTRAINT "simulation_campaigns_created_by_user_id_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "simulation_events" ADD CONSTRAINT "simulation_events_target_id_simulation_targets_id_fkey" FOREIGN KEY ("target_id") REFERENCES "simulation_targets"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "simulation_targets" ADD CONSTRAINT "simulation_targets_campaign_id_simulation_campaigns_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "simulation_campaigns"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "simulation_targets" ADD CONSTRAINT "simulation_targets_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "simulation_targets" ADD CONSTRAINT "simulation_targets_template_id_simulation_templates_id_fkey" FOREIGN KEY ("template_id") REFERENCES "simulation_templates"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "simulation_templates" ADD CONSTRAINT "simulation_templates_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "simulation_templates" ADD CONSTRAINT "simulation_templates_created_by_user_id_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "training_assignments" ADD CONSTRAINT "training_assignments_tenant_id_mail_tenants_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "mail_tenants"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "training_assignments" ADD CONSTRAINT "training_assignments_mailbox_id_mailboxes_id_fkey" FOREIGN KEY ("mailbox_id") REFERENCES "mailboxes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "training_assignments" ADD CONSTRAINT "training_assignments_module_id_training_modules_id_fkey" FOREIGN KEY ("module_id") REFERENCES "training_modules"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "training_assignments" ADD CONSTRAINT "training_assignments_LBG8jFNfqT7C_fkey" FOREIGN KEY ("simulation_target_id") REFERENCES "simulation_targets"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "training_assignments" ADD CONSTRAINT "training_assignments_assigned_by_user_id_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "training_modules" ADD CONSTRAINT "training_modules_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_user_id_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "user"("id") ON DELETE SET NULL;