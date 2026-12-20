import { Clock } from "@aegis/domain/helpers";

export class SystemClock extends Clock {
  now(): Date {
    return new Date(Date.now());
  }
}
