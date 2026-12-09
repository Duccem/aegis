import type { StringValueObject } from "./value-object";

export abstract class Entity {
  public readonly id: StringValueObject;

  constructor(id: StringValueObject) {
    this.id = id;
  }

  equals(entity?: Entity): boolean {
    if (entity === null || entity === undefined) {
      return false;
    }
    if (entity.id === undefined) {
      return false;
    }
    return this.id.equals(entity.id);
  }

  getId(): StringValueObject {
    return this.id;
  }
}

export const isEntity = (obj: unknown): obj is Entity => {
  return obj instanceof Entity;
};
