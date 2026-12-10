export abstract class ValueObject<T> {
  public readonly value: T;

  constructor(value: T) {
    this.value = value;
    this.validate(value);
  }

  equals(vo?: ValueObject<T>): boolean {
    if (vo === null || vo === undefined) {
      return false;
    }
    if (vo.value === undefined) {
      return false;
    }
    return JSON.stringify(this.value) === JSON.stringify(vo.value);
  }

  abstract validate(value: T): void;
  abstract toString(): string;
}

export class InvalidValueObjectError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidValueObjectError";
  }
}

export class StringValueObject extends ValueObject<string> {
  validate(value: string): void {
    if (typeof value !== "string") {
      throw new InvalidValueObjectError("Value must be a string");
    }
  }

  toString(): string {
    return this.value;
  }

  static fromString(value: string): StringValueObject {
    return new StringValueObject(value);
  }
}

export class NumberValueObject extends ValueObject<number> {
  validate(value: number): void {
    if (typeof value !== "number") {
      throw new InvalidValueObjectError("Value must be a number");
    }
  }

  toString(): string {
    return this.value.toString();
  }

  static fromValue(value: number): NumberValueObject {
    return new NumberValueObject(value);
  }
}

export class BooleanValueObject extends ValueObject<boolean> {
  validate(value: boolean): void {
    if (typeof value !== "boolean") {
      throw new InvalidValueObjectError("Value must be a boolean");
    }
  }

  toString(): string {
    return this.value.toString();
  }

  static fromValue(value: boolean): BooleanValueObject {
    return new BooleanValueObject(value);
  }
}

export class DateValueObject extends ValueObject<Date> {
  validate(value: Date): void {
    if (!(value instanceof Date) || isNaN(value.getTime())) {
      throw new InvalidValueObjectError("Value must be a valid Date");
    }
  }

  toString(): string {
    return this.value.toISOString();
  }

  static fromDate(value: Date): DateValueObject {
    return new DateValueObject(value);
  }
}

export abstract class Enumerator<T> extends ValueObject<T> {
  constructor(value: T) {
    super(value);
  }

  abstract validValues(): T[];

  validate(): void {
    const validValues = this.validValues();
    if (validValues.includes(this.value)) {
      throw new InvalidValueObjectError(
        `Invalid value for enumerator: ${this.value}. Valid values are: ${validValues.join(", ")}`,
      );
    }
  }
}

