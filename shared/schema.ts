import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  integer,
  boolean,
  text,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  walletAddress: varchar("wallet_address"),
  points: integer("points").default(0).notNull(),
  level: integer("level").default(1).notNull(),
  referralCode: varchar("referral_code").unique(),
  referredBy: varchar("referred_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Task categories
export const taskCategoryEnum = pgEnum("task_category", [
  "social",
  "referral",
  "engagement",
  "wallet",
  "community"
]);

// Task status
export const taskStatusEnum = pgEnum("task_status", [
  "active",
  "inactive",
  "completed"
]);

// Task verification types
export const taskVerificationEnum = pgEnum("task_verification", [
  "none",        // No verification needed (instant completion)
  "social",      // Social media verification (Twitter follow, etc.)
  "discord",     // Discord server join verification
  "telegram",    // Telegram channel join verification
  "wallet",      // Wallet connection verification
  "manual"       // Manual admin review
]);

// Tasks table
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  category: taskCategoryEnum("category").notNull(),
  points: integer("points").notNull(),
  icon: varchar("icon").notNull(),
  color: varchar("color").notNull(),
  duration: varchar("duration"),
  url: varchar("url"),
  isActive: boolean("is_active").default(true).notNull(),
  verificationType: taskVerificationEnum("verification_type").default("none").notNull(),
  verificationData: jsonb("verification_data"), // Store verification requirements (usernames to follow, server IDs, etc.)
  verificationInstructions: text("verification_instructions"), // Instructions for users on how to complete verification
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User task completions
export const userTasks = pgTable("user_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  taskId: varchar("task_id").references(() => tasks.id).notNull(),
  completedAt: timestamp("completed_at").defaultNow(),
  pointsEarned: integer("points_earned").notNull(),
});

// Task verification status
export const taskVerificationStatusEnum = pgEnum("verification_status", [
  "pending",     // Verification requested but not checked
  "verified",    // Verification successful
  "failed",      // Verification failed
  "manual"       // Requires manual review
]);

// Task verifications
export const taskVerifications = pgTable("task_verifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  taskId: varchar("task_id").references(() => tasks.id).notNull(),
  status: taskVerificationStatusEnum("status").default("pending").notNull(),
  verificationData: jsonb("verification_data"), // Store verification proof/responses
  attemptedAt: timestamp("attempted_at").defaultNow(),
  verifiedAt: timestamp("verified_at"),
  failureReason: text("failure_reason"),
});

// User referrals
export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerId: varchar("referrer_id").references(() => users.id).notNull(),
  referredId: varchar("referred_id").references(() => users.id).notNull(),
  pointsEarned: integer("points_earned").default(1000).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  completedTasks: many(userTasks),
  referrals: many(referrals, { relationName: "referrer" }),
  referredUsers: many(referrals, { relationName: "referred" }),
  referrer: one(users, {
    fields: [users.referredBy],
    references: [users.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ many }) => ({
  userTasks: many(userTasks),
}));

export const userTasksRelations = relations(userTasks, ({ one }) => ({
  user: one(users, {
    fields: [userTasks.userId],
    references: [users.id],
  }),
  task: one(tasks, {
    fields: [userTasks.taskId],
    references: [tasks.id],
  }),
}));

export const referralsRelations = relations(referrals, ({ one }) => ({
  referrer: one(users, {
    fields: [referrals.referrerId],
    references: [users.id],
    relationName: "referrer",
  }),
  referred: one(users, {
    fields: [referrals.referredId],
    references: [users.id],
    relationName: "referred",
  }),
}));

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;
export type UserTask = typeof userTasks.$inferSelect;
export type InsertUserTask = typeof userTasks.$inferInsert;
export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = typeof referrals.$inferInsert;
export type TaskVerification = typeof taskVerifications.$inferSelect;
export type InsertTaskVerification = typeof taskVerifications.$inferInsert;

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserTaskSchema = createInsertSchema(userTasks).omit({
  id: true,
  completedAt: true,
});

export const insertReferralSchema = createInsertSchema(referrals).omit({
  id: true,
  createdAt: true,
});

export const insertTaskVerificationSchema = createInsertSchema(taskVerifications).omit({
  id: true,
  attemptedAt: true,
  verifiedAt: true,
});
