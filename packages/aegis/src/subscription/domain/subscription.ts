import { AggregateRoot } from "@aegis/domain/aggregate";
import { DateValueObject, Enumerator, NumberValueObject, StringValueObject } from "@aegis/domain/value-object";
import { TenantId } from "../../tenant/domain/tenant";
import { MailboxId } from "../../tenant/domain/mailbox";

export type SubscriptionPrimitives = {
  id: string;
  tenantId: string;
  mailboxId: string;
  externalSubscriptionId: string;
  resource: string;
  clientStateHash: string;
  expiresAt: Date;
  status: string;
  lastRenewedAt: Date;
  lastNotificationAt?: Date | null;
  consecutiveFailures?: number | null;
  lastError?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export enum SubscriptionStates {
  active = "active",
  renewing = "renewing",
  failed = "failed",
  removed = "removed",
}

export class SubscriptionId extends StringValueObject {}
export class SubscriptionExternalId extends StringValueObject {}
export class SubscriptionResource extends StringValueObject {}
export class SubscriptionClientSecretHash extends StringValueObject {}
export class SubscriptionExpiresAt extends DateValueObject {}
export class SubscriptionStatus extends Enumerator<SubscriptionStates> {
  validValues(): SubscriptionStates[] {
    return Object.values(SubscriptionStates);
  }

  toString(): string {
    return this.value.toString();
  }

  static fromValue(value: string): SubscriptionStatus {
    return new SubscriptionStatus(value as SubscriptionStates);
  }
}
export class SubscriptionLastRenewedAt extends DateValueObject {}
export class SubscriptionLastNotificationAt extends DateValueObject {}
export class SubscriptionConsecutiveFailures extends NumberValueObject {}
export class SubscriptionLastError extends StringValueObject {}
export class SubscriptionCreatedAt extends DateValueObject {}
export class SubscriptionUpdatedAt extends DateValueObject {}

export class Subscription extends AggregateRoot {
  constructor(
    id: SubscriptionId,
    public tenantId: TenantId,
    public mailboxId: MailboxId,
    public externalSubscriptionId: SubscriptionExternalId,
    public resource: SubscriptionResource,
    public clientStateHash: SubscriptionClientSecretHash,
    public expiresAt: SubscriptionExpiresAt,
    public status: SubscriptionStatus,
    public lastRenewedAt: SubscriptionLastRenewedAt,
    public lastNotificationAt: SubscriptionLastNotificationAt | null,
    public consecutiveFailures: SubscriptionConsecutiveFailures | null,
    public lastError: SubscriptionLastError | null,
    public createdAt: SubscriptionCreatedAt,
    public updatedAt: SubscriptionUpdatedAt,
  ) {
    super(id);
  }

  static create(
    id: string,
    tenantId: string,
    mailboxId: string,
    externalSubscriptionId: string,
    resource: string,
    clientStateHash: string,
    expiresAt: Date,
    now: Date,
  ): Subscription {
    return new Subscription(
      SubscriptionId.fromString(id),
      TenantId.fromString(tenantId),
      MailboxId.fromString(mailboxId),
      SubscriptionExternalId.fromString(externalSubscriptionId),
      SubscriptionResource.fromString(resource),
      SubscriptionClientSecretHash.fromString(clientStateHash),
      SubscriptionExpiresAt.fromDate(expiresAt),
      SubscriptionStatus.fromValue(SubscriptionStates.active),
      SubscriptionLastRenewedAt.fromDate(now),
      null,
      null,
      null,
      SubscriptionCreatedAt.fromDate(now),
      SubscriptionUpdatedAt.fromDate(now),
    );
  }
}

export class SubscriptionMapper {
  static toPrimitives(data: Subscription): SubscriptionPrimitives {
    return {
      id: data.id.value,
      tenantId: data.tenantId.value,
      mailboxId: data.mailboxId.value,
      externalSubscriptionId: data.externalSubscriptionId.value,
      resource: data.resource.value,
      clientStateHash: data.clientStateHash.value,
      expiresAt: data.expiresAt.value,
      status: data.status.value,
      lastRenewedAt: data.lastRenewedAt.value,
      lastNotificationAt: data.lastNotificationAt?.value,
      consecutiveFailures: data.consecutiveFailures?.value,
      lastError: data.lastError?.value,
      createdAt: data.createdAt.value,
      updatedAt: data.updatedAt.value,
    };
  }

  static fromPrimitives(data: SubscriptionPrimitives): Subscription {
    return new Subscription(
      SubscriptionId.fromString(data.id),
      TenantId.fromString(data.tenantId),
      MailboxId.fromString(data.mailboxId),
      SubscriptionExternalId.fromString(data.externalSubscriptionId),
      SubscriptionResource.fromString(data.resource),
      SubscriptionClientSecretHash.fromString(data.clientStateHash),
      SubscriptionExpiresAt.fromDate(data.expiresAt),
      SubscriptionStatus.fromValue(data.status as SubscriptionStates),
      SubscriptionLastRenewedAt.fromDate(data.lastRenewedAt),
      data.lastNotificationAt ? SubscriptionLastNotificationAt.fromDate(data.lastNotificationAt) : null,
      data.consecutiveFailures ? SubscriptionConsecutiveFailures.fromValue(data.consecutiveFailures) : null,
      data.lastError ? SubscriptionLastError.fromString(data.lastError) : null,
      SubscriptionCreatedAt.fromDate(data.createdAt),
      SubscriptionUpdatedAt.fromDate(data.updatedAt),
    );
  }
}

