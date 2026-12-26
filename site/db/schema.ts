import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

// Files are never staged under the public asset path.
export const submissions = sqliteTable("submissions", {
 id: text("id").primaryKey(),
 owner: text("owner").notNull(), contact: text("contact").notNull(),
 team: text("team").notNull(), kind: text("kind").notNull(),
 event: text("event").notNull(), division: text("division").notNull(),
 entry: text("entry").notNull(), result: text("result").notNull(),
 evidence: text("evidence").notNull(),
 filename: text("filename").notNull(), bytes: integer("bytes").notNull(),
 status: text("status").notNull(), created: integer("created").notNull(),
 target: text("target").notNull(), previous: text("previous").notNull(),
 note: text("note").notNull(),
}, t=>[index("submitter_records").on(t.owner,t.created),index("review_queue").on(t.status,t.created)]);
export const history = sqliteTable("history", {
 id: text("id").primaryKey(), version: text("version").notNull(),
 team: text("team").notNull(),event: text("event").notNull(),division: text("division").notNull(),
 entry: text("entry").notNull(), result: text("result").notNull(),
 evidence: text("evidence").notNull(), changed: integer("changed").notNull()
},t=>[index("team_history").on(t.team,t.changed)]);
