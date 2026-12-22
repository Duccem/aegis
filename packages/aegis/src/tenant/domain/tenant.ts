import { AggregateRoot } from "@aegis/domain/aggregate";
import {
  DateValueObject,
  Enumerator,
  InvalidValueObjectError,
  StringValueObject,
  ValueObject,
} from "@aegis/domain/value-object";
import { Mailbox, MailboxMapper, MailboxStatuses, type MailboxPrimitives } from "./mailbox";
import { TenantConnectedEvent } from "./tenant-connected-event";
import { MailboxCreatedEvent } from "./mailbox-created-event";

export enum MailProviders {
  microsoft = "microsoft",
  googlee = "google",
}
export enum TenantStatuses {
  pending = "pending",
  connected = "connected",
  syncing = "syncing",
  disconnected = "disconnected",
  error = "error",
}
export type TenantSettings = {
  autoQuarantineThreshold?: number; // 0-100
  retentionDays?: number;
  monitorJunkFolder?: boolean;
};
export type TenantPrimitives = {
  id: string;
  organizationId: string;
  provider: MailProviders;
  externalTenantId: string;
  displayName: string;
  primaryDomain: string;
  verifiedDomains: string[];
  status: TenantStatuses;
  connectedByUserId: string;
  connectedAt: Date | null;
  disconnectedAt: Date | null;
  lastError: string | null;
  lastErrorAt: Date | null;
  settings: TenantSettings;
  createdAt: Date;
  updatedAt: Date;
  mailboxes: MailboxPrimitives[] | null;
};

export class TenantId extends StringValueObject {}
export class TenantOrganizationId extends StringValueObject {}
export class TenantProvider extends Enumerator<MailProviders> {
  validValues(): MailProviders[] {
    return Object.values(MailProviders);
  }

  toString(): string {
    return this.value.toString();
  }

  static fromValue(value: string): TenantProvider {
    return new TenantProvider(value as MailProviders);
  }
}
export class TenantExternalId extends StringValueObject {}
export class TenantDisplayName extends StringValueObject {}
export class TenantPrimaryDomain extends StringValueObject {}
export class TenantVerifiedDomains extends ValueObject<Array<string>> {
  equals(vo?: ValueObject<string[]> | undefined): boolean {
    if (!vo || !vo.value) return false;
    if (vo.value.length !== this.value.length) return false;
    for (const [index, domain] of this.value.entries()) {
      if (vo.value[index] !== domain) return false;
    }

    return true;
  }

  validate(value: string[]): void {
    if (!value) throw new InvalidValueObjectError("Verified domains must be an array of strings");
  }

  toString(): string {
    return JSON.stringify(this.value);
  }

  static fromArray(values: string[]): TenantVerifiedDomains {
    return new TenantVerifiedDomains(values);
  }

  static empty(): TenantVerifiedDomains {
    return new TenantVerifiedDomains([]);
  }
}
export class TenantStatus extends Enumerator<TenantStatuses> {
  validValues(): TenantStatuses[] {
    return Object.values(TenantStatuses);
  }

  toString(): string {
    return this.value.toString();
  }

  static fromValue(value: string): TenantStatus {
    return new TenantStatus(value as TenantStatuses);
  }
}
export class TenantConnectedByUserId extends StringValueObject {}
export class TenantConnectedAt extends DateValueObject {}
export class TenantDisconnectedAt extends DateValueObject {}
export class TenantLastError extends StringValueObject {}
export class TenantLastErrorAt extends DateValueObject {}
export class TenantSetting extends ValueObject<TenantSettings> {
  validate(value: TenantSettings): void {
    if (!value) throw new InvalidValueObjectError("Settings must be defined");
  }

  equals(vo?: ValueObject<TenantSettings> | undefined): boolean {
    if (!vo) return false;
    return (
      this.value.autoQuarantineThreshold === vo.value.autoQuarantineThreshold &&
      this.value.monitorJunkFolder === vo.value.monitorJunkFolder &&
      this.value.retentionDays === vo.value.retentionDays
    );
  }

  toString(): string {
    return JSON.stringify(this.value);
  }

  static initialize() {
    return new TenantSetting({
      autoQuarantineThreshold: 0,
      monitorJunkFolder: false,
      retentionDays: 50,
    });
  }

  static fromValue(value: any) {
    return new TenantSetting(value as TenantSettings);
  }
}
export class TenantCreatedAt extends DateValueObject {}
export class TenantUpdatedAt extends DateValueObject {}

export class Tenant extends AggregateRoot {
  constructor(
    id: TenantId,
    public organizationId: TenantOrganizationId,
    public provider: TenantProvider,
    public externalTenantId: TenantExternalId,
    public displayName: TenantDisplayName,
    public primaryDomain: TenantPrimaryDomain,
    public verifiedDomains: TenantVerifiedDomains,
    public status: TenantStatus,
    public connectedByUserId: TenantConnectedByUserId,
    public connectedAt: TenantConnectedAt | null,
    public disconnectedAt: TenantDisconnectedAt | null,
    public lastError: TenantLastError | null,
    public lastErrorAt: TenantLastErrorAt | null,
    public settings: TenantSetting,
    public createdAt: TenantCreatedAt,
    public updatedAt: TenantUpdatedAt,
    public mailboxes: Mailbox[] | null,
  ) {
    super(id);
  }

  static create(
    id: string,
    organizationId: string,
    provider: MailProviders,
    externalTenantId: string,
    displayName: string,
    primaryDomain: string,
    verifiedDomains: string[],
    connectedByUserId: string,
    now: Date,
  ) {
    return new Tenant(
      TenantId.fromString(id),
      TenantOrganizationId.fromString(organizationId),
      TenantProvider.fromValue(provider),
      TenantExternalId.fromString(externalTenantId),
      TenantDisplayName.fromString(displayName),
      TenantPrimaryDomain.fromString(primaryDomain),
      TenantVerifiedDomains.fromArray(verifiedDomains),
      TenantStatus.fromValue(TenantStatuses.pending),
      TenantConnectedByUserId.fromString(connectedByUserId),
      null,
      null,
      null,
      null,
      TenantSetting.initialize(),
      TenantCreatedAt.fromDate(now),
      TenantUpdatedAt.fromDate(now),
      null,
    );
  }

  connect(now: Date) {
    this.connectedAt = TenantConnectedAt.fromDate(now);
    this.record(new TenantConnectedEvent(this.id.value, this.externalTenantId.value));
  }

  addMailbox(
    id: string,
    externalUserId: string,
    email: string,
    displayName: string,
    jobTitle: string,
    department: string,
    status: MailboxStatuses,
    now: Date,
  ) {
    if (!this.mailboxes) {
      this.mailboxes = [];
    }
    const mailbox = Mailbox.create(
      id,
      this.id.value,
      externalUserId,
      email,
      displayName,
      jobTitle,
      department,
      false,
      status,
      now,
    );
    this.mailboxes.push(mailbox);

    this.record(new MailboxCreatedEvent(mailbox.id.value, undefined, now));
  }
}

export class TenantMapper {
  static fromPrimitives(primitives: TenantPrimitives): Tenant {
    return new Tenant(
      TenantId.fromString(primitives.id),
      TenantOrganizationId.fromString(primitives.organizationId),
      TenantProvider.fromValue(primitives.provider),
      TenantExternalId.fromString(primitives.externalTenantId),
      TenantDisplayName.fromString(primitives.displayName),
      TenantPrimaryDomain.fromString(primitives.primaryDomain),
      TenantVerifiedDomains.fromArray(primitives.verifiedDomains),
      TenantStatus.fromValue(primitives.status),
      TenantConnectedByUserId.fromString(primitives.connectedByUserId),
      primitives.connectedAt ? TenantConnectedAt.fromDate(primitives.connectedAt) : null,
      primitives.disconnectedAt ? TenantDisconnectedAt.fromDate(primitives.disconnectedAt) : null,
      primitives.lastError ? TenantLastError.fromString(primitives.lastError) : null,
      primitives.lastErrorAt ? TenantLastErrorAt.fromDate(primitives.lastErrorAt) : null,
      TenantSetting.fromValue(primitives.settings),
      TenantCreatedAt.fromDate(primitives.createdAt),
      TenantUpdatedAt.fromDate(primitives.updatedAt),
      primitives.mailboxes ? primitives.mailboxes.map((mailbox) => MailboxMapper.fromPrimitives(mailbox)) : null,
    );
  }

  static toPrimitives(tenant: Tenant): TenantPrimitives {
    return {
      id: tenant.id.value,
      organizationId: tenant.organizationId.value,
      provider: tenant.provider.value,
      externalTenantId: tenant.externalTenantId.value,
      displayName: tenant.displayName.value,
      primaryDomain: tenant.primaryDomain.value,
      verifiedDomains: tenant.verifiedDomains.value,
      status: tenant.status.value,
      connectedByUserId: tenant.connectedByUserId.value,
      connectedAt: tenant.connectedAt ? tenant.connectedAt.value : null,
      disconnectedAt: tenant.disconnectedAt ? tenant.disconnectedAt.value : null,
      lastError: tenant.lastError ? tenant.lastError.value : null,
      lastErrorAt: tenant.lastErrorAt ? tenant.lastErrorAt.value : null,
      settings: tenant.settings.value,
      createdAt: tenant.createdAt.value,
      updatedAt: tenant.updatedAt.value,
      mailboxes: tenant.mailboxes ? tenant.mailboxes.map((mailbox) => MailboxMapper.toPrimitives(mailbox)) : null,
    };
  }
}

