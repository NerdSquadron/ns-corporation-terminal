import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const rankEnum = pgEnum("rank", ["OVERSEER", "EXECUTIVE", "ADMIN", "WORKER"]);
export const sectorEnum = pgEnum("sector", ["DEFENSE", "COMMUNITY", "ADMINISTRATIVE", "COMMAND"]);
export const statusEnum = pgEnum("status", ["ONLINE", "BUSY", "OFFLINE"]);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  rank: rankEnum("rank").notNull(),
  sector: sectorEnum("sector").notNull(),
  status: statusEnum("status").default("OFFLINE"),
  ipAddress: text("ip_address"),
  lastLogin: timestamp("last_login"),
  isActive: boolean("is_active").default(true),
  isFrozen: boolean("is_frozen").default(false),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const communicationGroups = pgTable("communication_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  sector: sectorEnum("sector").notNull(),
  adminId: varchar("admin_id").references(() => users.id),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const groupMembers = pgTable("group_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").notNull().references(() => communicationGroups.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  joinedAt: timestamp("joined_at").default(sql`now()`),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").notNull().references(() => communicationGroups.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  sentAt: timestamp("sent_at").default(sql`now()`),
});

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  type: text("type").notNull(), // 'CORPORATE', 'SECTOR', 'PERSONAL'
  assignedById: varchar("assigned_by_id").notNull().references(() => users.id),
  assignedToId: varchar("assigned_to_id").references(() => users.id),
  groupId: varchar("group_id").references(() => communicationGroups.id),
  priority: text("priority").default("STANDARD"), // 'CRITICAL', 'STANDARD', 'LOW'
  status: text("status").default("PENDING"), // 'PENDING', 'IN_PROGRESS', 'COMPLETED'
  progress: integer("progress").default(0),
  dueDate: timestamp("due_date"),
  createdAt: timestamp("created_at").default(sql`now()`),
  completedAt: timestamp("completed_at"),
});

export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: text("action").notNull(),
  details: text("details"),
  ipAddress: text("ip_address"),
  timestamp: timestamp("timestamp").default(sql`now()`),
});

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  adminGroups: many(communicationGroups),
  groupMemberships: many(groupMembers),
  sentMessages: many(messages),
  assignedTasks: many(tasks, { relationName: "assignedTasks" }),
  createdTasks: many(tasks, { relationName: "createdTasks" }),
  activityLogs: many(activityLogs),
  sessions: many(sessions),
}));

export const communicationGroupsRelations = relations(communicationGroups, ({ one, many }) => ({
  admin: one(users, {
    fields: [communicationGroups.adminId],
    references: [users.id],
  }),
  members: many(groupMembers),
  messages: many(messages),
  tasks: many(tasks),
}));

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  group: one(communicationGroups, {
    fields: [groupMembers.groupId],
    references: [communicationGroups.id],
  }),
  user: one(users, {
    fields: [groupMembers.userId],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  group: one(communicationGroups, {
    fields: [messages.groupId],
    references: [communicationGroups.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  assignedBy: one(users, {
    fields: [tasks.assignedById],
    references: [users.id],
    relationName: "createdTasks",
  }),
  assignedTo: one(users, {
    fields: [tasks.assignedToId],
    references: [users.id],
    relationName: "assignedTasks",
  }),
  group: one(communicationGroups, {
    fields: [tasks.groupId],
    references: [communicationGroups.id],
  }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, {
    fields: [activityLogs.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  lastLogin: true,
  status: true,
  ipAddress: true,
});

export const insertGroupSchema = createInsertSchema(communicationGroups).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  sentAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  timestamp: true,
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type CommunicationGroup = typeof communicationGroups.$inferSelect;
export type InsertCommunicationGroup = z.infer<typeof insertGroupSchema>;
export type GroupMember = typeof groupMembers.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
