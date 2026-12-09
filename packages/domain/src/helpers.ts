export abstract class UUID {
  abstract generate(): string;
}
export abstract class Hash {
  abstract hash(data: string): Promise<string>;
  abstract compare(data: string, hashed: string): Promise<boolean>;
}
export abstract class Clock {
  abstract now(): Date;
}

