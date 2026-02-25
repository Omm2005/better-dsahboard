import { pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const teamMemberRoleEnum = pgEnum("team_member_role", [
  "lead_ambassador",
  "ambassador",
]);

export const teamStatusEnum = pgEnum("team_status", ["active", "inactive"]);

export const teams = pgTable("teams", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  color: text("color"),
  description: text("description"),
  organizationId: text("organization_id")
    .notNull()
    .$defaultFn(() => crypto.randomUUID()),
  leadId: text("lead_id"),
  status: teamStatusEnum("status").default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date()),
});

export const teamMembers = pgTable("team_members", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  teamId: text("team_id")
    .notNull()
    .references(() => teams.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  role: teamMemberRoleEnum("role").notNull().default("ambassador"),
  status: teamStatusEnum("status").default("active"),
  joinedAt: timestamp("joined_at").defaultNow(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date()),
});
