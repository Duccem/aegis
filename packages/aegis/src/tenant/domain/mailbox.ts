import { Entity } from "@aegis/domain/entity";
import {
  BooleanValueObject,
  DateValueObject,
  Enumerator,
  NumberValueObject,
  StringValueObject,
} from "@aegis/domain/value-object";

export enum MailboxStatuses {
  active = "active",
  excluded = "excluded",
  deleted = "deleted",
}

export type MailboxPrimitives = {
  id: string;
  tenantId: string;
  externalUserId: string;
  email: string;
  displayName: string;
  jobTitle: string;
  department: string;
  isVip: boolean;
  status: MailboxStatuses;
  riskScore: number;
  riskScoreUpdatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export class MailboxId extends StringValueObject {}
export class MailboxTenantId extends StringValueObject {}
export class MailboxExternalUserId extends StringValueObject {}
export class MailboxEmail extends StringValueObject {}
export class MailboxDisplayName extends StringValueObject {}
export class MailboxJobTitle extends StringValueObject {}
export class MailboxDepartment extends StringValueObject {}
export class MailboxIsVip extends BooleanValueObject {}
export class MailboxStatus extends Enumerator<MailboxStatuses> {
  validValues(): MailboxStatuses[] {
    return Object.values(MailboxStatuses);
  }

  toString(): string {
    return this.value.toString();
  }

  static fromString(value: string): MailboxStatus {
    return new MailboxStatus(value as MailboxStatuses);
  }

  static active(): MailboxStatus {
    return new MailboxStatus(MailboxStatuses.active);
  }

  static excluded(): MailboxStatus {
    return new MailboxStatus(MailboxStatuses.excluded);
  }

  static deleted(): MailboxStatus {
    return new MailboxStatus(MailboxStatuses.deleted);
  }
}

export class MailboxRiskScore extends NumberValueObject {
  static initialize(): MailboxRiskScore {
    return new MailboxRiskScore(100);
  }
}
export class MailboxRiskScoreUpdatedAt extends DateValueObject {}
export class MailboxCreatedAt extends DateValueObject {}
export class MailboxUpdatedAt extends DateValueObject {}

export class Mailbox extends Entity {
  constructor(
    id: MailboxId,
    public tenantId: MailboxTenantId,
    public externalUserId: MailboxExternalUserId,
    public email: MailboxEmail,
    public displayName: MailboxDisplayName,
    public jobTitle: MailboxJobTitle,
    public department: MailboxDepartment,
    public isVip: MailboxIsVip,
    public status: MailboxStatus,
    public riskScore: MailboxRiskScore,
    public riskScoreUpdatedAt: MailboxRiskScoreUpdatedAt,
    public cratedAt: MailboxCreatedAt,
    public updatedAt: MailboxUpdatedAt,
  ) {
    super(id);
  }

  static create(
    id: string,
    tenantId: string,
    externalUserId: string,
    email: string,
    displayName: string,
    jobTitle: string,
    department: string,
    isVip: boolean,
    status: MailboxStatuses,
    now: Date,
  ) {
    return new Mailbox(
      MailboxId.fromString(id),
      MailboxTenantId.fromString(tenantId),
      MailboxExternalUserId.fromString(externalUserId),
      MailboxEmail.fromString(email),
      MailboxDisplayName.fromString(displayName),
      MailboxJobTitle.fromString(jobTitle),
      MailboxDepartment.fromString(department),
      MailboxIsVip.fromValue(isVip),
      MailboxStatus.fromString(status),
      MailboxRiskScore.initialize(),
      MailboxRiskScoreUpdatedAt.fromDate(now),
      MailboxCreatedAt.fromDate(now),
      MailboxUpdatedAt.fromDate(now),
    );
  }
}

export class MailboxMapper {
  static fromPrimitives(primitives: MailboxPrimitives): Mailbox {
    return new Mailbox(
      MailboxId.fromString(primitives.id),
      MailboxTenantId.fromString(primitives.tenantId),
      MailboxExternalUserId.fromString(primitives.externalUserId),
      MailboxEmail.fromString(primitives.email),
      MailboxDisplayName.fromString(primitives.displayName),
      MailboxJobTitle.fromString(primitives.jobTitle),
      MailboxDepartment.fromString(primitives.department),
      MailboxIsVip.fromValue(primitives.isVip),
      MailboxStatus.fromString(primitives.status),
      MailboxRiskScore.fromValue(primitives.riskScore),
      MailboxRiskScoreUpdatedAt.fromDate(primitives.riskScoreUpdatedAt),
      MailboxCreatedAt.fromDate(primitives.createdAt),
      MailboxUpdatedAt.fromDate(primitives.updatedAt),
    );
  }

  static toPrimitives(mailbox: Mailbox): MailboxPrimitives {
    return {
      id: mailbox.id.value,
      tenantId: mailbox.tenantId.value,
      externalUserId: mailbox.externalUserId.value,
      email: mailbox.email.value,
      displayName: mailbox.displayName.value,
      jobTitle: mailbox.jobTitle.value,
      department: mailbox.department.value,
      isVip: mailbox.isVip.value,
      status: mailbox.status.value,
      riskScore: mailbox.riskScore.value,
      riskScoreUpdatedAt: mailbox.riskScoreUpdatedAt.value,
      createdAt: mailbox.cratedAt.value,
      updatedAt: mailbox.updatedAt.value,
    };
  }
}

