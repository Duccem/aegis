import { Entity } from "@aegis/domain/entity";
import {
  DateValueObject,
  Enumerator,
  InvalidValueObjectError,
  StringValueObject,
  ValueObject,
} from "@aegis/domain/value-object";
import { SubscriptionId } from "./subscription";

export enum SubscriptionEventTypes {
  reauthorizationRequired = "reauthorizationRequired",
  subscriptionRemoved = "subscriptionRemoved",
  missed = "missed",
  created = "created",
  renewed = "renewed",
  renew_failed = "renew_failed",
}

export type SubscriptionEventPrimitives = {
  id: string;
  subscriptionId: string;
  type: string;
  details: Record<string, unknown>;
  occurredAt: Date;
};

export class SubscriptionEventId extends StringValueObject {}
export class SubscriptionEventType extends Enumerator<SubscriptionEventTypes> {
  validValues(): SubscriptionEventTypes[] {
    return Object.values(SubscriptionEventTypes);
  }

  toString(): string {
    return this.value.toString();
  }

  static fromValue(value: string): SubscriptionEventType {
    return new SubscriptionEventType(value as SubscriptionEventTypes);
  }
}
export class SubscriptionEventDetails extends ValueObject<any> {
  validate(value: any): void {
    if (!value) throw new InvalidValueObjectError("Details must be defined");
  }

  toString(): string {
    return JSON.stringify(this.value);
  }
}
export class SubscriptionEventOccurredAt extends DateValueObject {}
export class SubscriptionEvent extends Entity {
  constructor(
    id: SubscriptionEventId,
    public subscriptionId: SubscriptionId,
    public type: SubscriptionEventType,
    public details: SubscriptionEventDetails,
    public occurredAt: SubscriptionEventOccurredAt,
  ) {
    super(id);
  }

  static create(
    id: string,
    subscriptionId: string,
    type: SubscriptionEventTypes,
    details: Record<string, unknown>,
    occurredAt: Date,
  ) {
    return new SubscriptionEvent(
      SubscriptionEventId.fromString(id),
      SubscriptionId.fromString(subscriptionId),
      SubscriptionEventType.fromValue(type),
      new SubscriptionEventDetails(details),
      SubscriptionEventOccurredAt.fromDate(occurredAt),
    );
  }
}

export class SubscriptionEventMapper {
  static toPrimitives(data: SubscriptionEvent): SubscriptionEventPrimitives {
    return {
      id: data.id.value,
      subscriptionId: data.subscriptionId.value,
      type: data.type.value,
      details: data.details.value,
      occurredAt: data.occurredAt.value,
    };
  }

  static fromPrimitives(data: SubscriptionEventPrimitives): SubscriptionEvent {
    return new SubscriptionEvent(
      SubscriptionEventId.fromString(data.id),
      SubscriptionId.fromString(data.subscriptionId),
      SubscriptionEventType.fromValue(data.type),
      new SubscriptionEventDetails(data.details),
      SubscriptionEventOccurredAt.fromDate(data.occurredAt),
    );
  }
}

