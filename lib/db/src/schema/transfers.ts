import { pgTable, serial, text, timestamp, integer, bigint } from "drizzle-orm/pg-core";
import { users } from "./users";

export const transfers = pgTable("transfers", {
  id: serial("id").primaryKey(),
  fromUserId: integer("from_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  toUserId: integer("to_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fromIban: text("from_iban").notNull(),
  toIban: text("to_iban").notNull(),
  amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Transfer = typeof transfers.$inferSelect;
