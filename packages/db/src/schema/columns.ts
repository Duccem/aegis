import { timestamp } from "drizzle-orm/pg-core";

/** Timestamp con zona horaria, devuelto como Date. */
export const ts = (name: string) =>
  timestamp(name, { withTimezone: true, mode: "date" });

export const timestamps = {
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};
