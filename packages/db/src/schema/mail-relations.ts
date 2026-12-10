import { defineRelationsPart } from "drizzle-orm";

import { organization, user } from "./auth";
import {
  detectionRules,
  detectionSignals,
  llmClassifications,
  messageAnalyses,
} from "./detection";
import {
  incidentEvents,
  incidentMessages,
  incidents,
  remediationActions,
  responsePolicies,
  userReports,
} from "./incidents";
import { mailboxes, mailboxRiskSnapshots, mailTenants } from "./mail-tenants";
import { notificationChannels, notifications } from "./notifications";
import {
  simulationCampaigns,
  simulationEvents,
  simulationTargets,
  simulationTemplates,
  trainingAssignments,
  trainingModules,
} from "./training";
import {
  messageAttachments,
  messageRecipients,
  messages,
  messageUrls,
} from "./messages";
import {
  mailboxSyncCursors,
  providerSubscriptions,
  subscriptionEvents,
} from "./sync";

export const mailRelations = defineRelationsPart(
  {
    organization,
    user,
    mailTenants,
    mailboxes,
    providerSubscriptions,
    subscriptionEvents,
    mailboxSyncCursors,
    messages,
    messageRecipients,
    messageUrls,
    messageAttachments,
    messageAnalyses,
    detectionSignals,
    detectionRules,
    incidents,
    incidentMessages,
    incidentEvents,
    remediationActions,
    userReports,
    llmClassifications,
    responsePolicies,
    mailboxRiskSnapshots,
    notificationChannels,
    notifications,
    simulationTemplates,
    simulationCampaigns,
    simulationTargets,
    simulationEvents,
    trainingModules,
    trainingAssignments,
  },
  (r) => ({
    mailTenants: {
      organization: r.one.organization({
        from: r.mailTenants.organizationId,
        to: r.organization.id,
      }),
      mailboxes: r.many.mailboxes(),
      incidents: r.many.incidents(),
      responsePolicies: r.many.responsePolicies(),
      simulationCampaigns: r.many.simulationCampaigns(),
    },
    mailboxes: {
      tenant: r.one.mailTenants({
        from: r.mailboxes.tenantId,
        to: r.mailTenants.id,
      }),
      subscriptions: r.many.providerSubscriptions(),
      syncCursors: r.many.mailboxSyncCursors(),
      messages: r.many.messages(),
      riskSnapshots: r.many.mailboxRiskSnapshots(),
      simulationTargets: r.many.simulationTargets(),
      trainingAssignments: r.many.trainingAssignments(),
    },
    mailboxRiskSnapshots: {
      mailbox: r.one.mailboxes({
        from: r.mailboxRiskSnapshots.mailboxId,
        to: r.mailboxes.id,
      }),
    },
    providerSubscriptions: {
      mailbox: r.one.mailboxes({
        from: r.providerSubscriptions.mailboxId,
        to: r.mailboxes.id,
      }),
      events: r.many.subscriptionEvents(),
    },
    subscriptionEvents: {
      subscription: r.one.providerSubscriptions({
        from: r.subscriptionEvents.subscriptionId,
        to: r.providerSubscriptions.id,
      }),
    },
    mailboxSyncCursors: {
      mailbox: r.one.mailboxes({
        from: r.mailboxSyncCursors.mailboxId,
        to: r.mailboxes.id,
      }),
    },
    messages: {
      tenant: r.one.mailTenants({
        from: r.messages.tenantId,
        to: r.mailTenants.id,
      }),
      mailbox: r.one.mailboxes({
        from: r.messages.mailboxId,
        to: r.mailboxes.id,
      }),
      recipients: r.many.messageRecipients(),
      urls: r.many.messageUrls(),
      attachments: r.many.messageAttachments(),
      analyses: r.many.messageAnalyses(),
      incidents: r.many.incidents({
        from: r.messages.id.through(r.incidentMessages.messageId),
        to: r.incidents.id.through(r.incidentMessages.incidentId),
      }),
      reports: r.many.userReports(),
      simulationTarget: r.one.simulationTargets({
        from: r.messages.simulationTargetId,
        to: r.simulationTargets.id,
      }),
    },
    messageRecipients: {
      message: r.one.messages({
        from: r.messageRecipients.messageId,
        to: r.messages.id,
      }),
    },
    messageUrls: {
      message: r.one.messages({
        from: r.messageUrls.messageId,
        to: r.messages.id,
      }),
    },
    messageAttachments: {
      message: r.one.messages({
        from: r.messageAttachments.messageId,
        to: r.messages.id,
      }),
    },
    messageAnalyses: {
      message: r.one.messages({
        from: r.messageAnalyses.messageId,
        to: r.messages.id,
      }),
      signals: r.many.detectionSignals(),
      llmClassifications: r.many.llmClassifications(),
    },
    llmClassifications: {
      analysis: r.one.messageAnalyses({
        from: r.llmClassifications.analysisId,
        to: r.messageAnalyses.id,
      }),
    },
    detectionSignals: {
      analysis: r.one.messageAnalyses({
        from: r.detectionSignals.analysisId,
        to: r.messageAnalyses.id,
      }),
      rule: r.one.detectionRules({
        from: r.detectionSignals.ruleId,
        to: r.detectionRules.id,
      }),
    },
    incidents: {
      tenant: r.one.mailTenants({
        from: r.incidents.tenantId,
        to: r.mailTenants.id,
      }),
      assignee: r.one.user({
        from: r.incidents.assignedToUserId,
        to: r.user.id,
      }),
      messages: r.many.messages({
        from: r.incidents.id.through(r.incidentMessages.incidentId),
        to: r.messages.id.through(r.incidentMessages.messageId),
      }),
      events: r.many.incidentEvents(),
      remediations: r.many.remediationActions(),
    },
    incidentEvents: {
      incident: r.one.incidents({
        from: r.incidentEvents.incidentId,
        to: r.incidents.id,
      }),
    },
    remediationActions: {
      incident: r.one.incidents({
        from: r.remediationActions.incidentId,
        to: r.incidents.id,
      }),
      message: r.one.messages({
        from: r.remediationActions.messageId,
        to: r.messages.id,
      }),
      policy: r.one.responsePolicies({
        from: r.remediationActions.policyId,
        to: r.responsePolicies.id,
      }),
    },
    responsePolicies: {
      tenant: r.one.mailTenants({
        from: r.responsePolicies.tenantId,
        to: r.mailTenants.id,
      }),
      remediations: r.many.remediationActions(),
    },
    notificationChannels: {
      organization: r.one.organization({
        from: r.notificationChannels.organizationId,
        to: r.organization.id,
      }),
      notifications: r.many.notifications(),
    },
    notifications: {
      channel: r.one.notificationChannels({
        from: r.notifications.channelId,
        to: r.notificationChannels.id,
      }),
      incident: r.one.incidents({
        from: r.notifications.incidentId,
        to: r.incidents.id,
      }),
    },
    simulationCampaigns: {
      tenant: r.one.mailTenants({
        from: r.simulationCampaigns.tenantId,
        to: r.mailTenants.id,
      }),
      targets: r.many.simulationTargets(),
    },
    simulationTargets: {
      campaign: r.one.simulationCampaigns({
        from: r.simulationTargets.campaignId,
        to: r.simulationCampaigns.id,
      }),
      mailbox: r.one.mailboxes({
        from: r.simulationTargets.mailboxId,
        to: r.mailboxes.id,
      }),
      template: r.one.simulationTemplates({
        from: r.simulationTargets.templateId,
        to: r.simulationTemplates.id,
      }),
      events: r.many.simulationEvents(),
    },
    simulationEvents: {
      target: r.one.simulationTargets({
        from: r.simulationEvents.targetId,
        to: r.simulationTargets.id,
      }),
    },
    trainingAssignments: {
      mailbox: r.one.mailboxes({
        from: r.trainingAssignments.mailboxId,
        to: r.mailboxes.id,
      }),
      module: r.one.trainingModules({
        from: r.trainingAssignments.moduleId,
        to: r.trainingModules.id,
      }),
      simulationTarget: r.one.simulationTargets({
        from: r.trainingAssignments.simulationTargetId,
        to: r.simulationTargets.id,
      }),
    },
    userReports: {
      message: r.one.messages({
        from: r.userReports.messageId,
        to: r.messages.id,
      }),
      reportedBy: r.one.mailboxes({
        from: r.userReports.reportedByMailboxId,
        to: r.mailboxes.id,
      }),
    },
  }),
);
