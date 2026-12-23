# Value Objects

The value objects represent on value inside our entities and they are inmutables and are defined by their value, this objects have the validation and behavior for this data in specific.

## Example

You can find an example of one value object on `/packages/aegis/src/tenant/domain/mailbox.ts`

```typescript
export class UserEmail extends StringValueObject {
  private reg: RegExp = new RegExp("/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/");

  validate(value: string) {
    if (!reg.test(value)) {
      throw new InvalidValueObjectError("Mail must have the string@subdomain.domain structure");
    }
  }

  domain(): string {
    return this.value.split("@")[1] ?? "";
  }

  static fromValue(value: string): UserEmail {
    return new UserEmail(value);
  }
}

export class Age extends NumberValueObject {
  validate(value: number) {
    if (value < 0) {
      throw new InvalidValueObjectError("Age must be positive");
    }
  }

  birthYear(): number {
    return new Date().getFullYear() - this.value;
  }

  static born(): Age {
    return new Age(0);
  }
}
```

