import { UUID } from "@aegis/domain/helpers";
import { v7 } from "uuid";

export class V7UUID extends UUID {
  generate(): string {
    return v7();
  }
}
