import type { Entity } from "./entity";

export abstract class Mapper<T extends Entity> {
  abstract toDomain(raw: unknown): T;
  abstract toPersistence(entity: T): unknown;
  abstract toDTO(entity: T): unknown;
}
