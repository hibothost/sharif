import {
  users,
  tasks,
  userTasks,
  referrals,
  type User,
  type UpsertUser,
  type Task,
  type InsertTask,
  type UserTask,
  type InsertUserTask,
  type Referral,
  type InsertReferral,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, count, sum } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Wallet operations
  updateWalletAddress(userId: string, walletAddress: string): Promise<User>;
  
  // Task operations
  getTasks(isActive?: boolean): Promise<Task[]>;
  getTask(id: string): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  
  // User task operations
  getUserTasks(userId: string): Promise<UserTask[]>;
  completeTask(userTask: InsertUserTask): Promise<UserTask>;
  isTaskCompleted(userId: string, taskId: string): Promise<boolean>;
  
  // Points and progress
  getUserStats(userId: string): Promise<{
    points: number;
    level: number;
    completedTasks: number;
    referrals: number;
  }>;
  
  // Leaderboard
  getLeaderboard(limit?: number): Promise<Array<User & { rank: number }>>;
  
  // Referral operations
  createReferral(referral: InsertReferral): Promise<Referral>;
  getUserReferrals(userId: string): Promise<Referral[]>;
  generateReferralCode(userId: string): Promise<string>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    
    // Generate referral code if not exists
    if (!user.referralCode) {
      const referralCode = `GEO${user.id.slice(-6).toUpperCase()}`;
      await db
        .update(users)
        .set({ referralCode })
        .where(eq(users.id, user.id));
      user.referralCode = referralCode;
    }
    
    return user;
  }

  async updateWalletAddress(userId: string, walletAddress: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ walletAddress, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Task operations
  async getTasks(isActive: boolean = true): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.isActive, isActive))
      .orderBy(desc(tasks.points));
  }

  async getTask(id: string): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task;
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  // User task operations
  async getUserTasks(userId: string): Promise<UserTask[]> {
    return await db
      .select()
      .from(userTasks)
      .where(eq(userTasks.userId, userId))
      .orderBy(desc(userTasks.completedAt));
  }

  async completeTask(userTask: InsertUserTask): Promise<UserTask> {
    // Start transaction
    const [completedTask] = await db
      .insert(userTasks)
      .values(userTask)
      .returning();

    // Update user points
    await db
      .update(users)
      .set({
        points: sql`${users.points} + ${userTask.pointsEarned}`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userTask.userId));

    return completedTask;
  }

  async isTaskCompleted(userId: string, taskId: string): Promise<boolean> {
    const [result] = await db
      .select({ count: count() })
      .from(userTasks)
      .where(and(eq(userTasks.userId, userId), eq(userTasks.taskId, taskId)));
    
    return result.count > 0;
  }

  // Points and progress
  async getUserStats(userId: string): Promise<{
    points: number;
    level: number;
    completedTasks: number;
    referrals: number;
  }> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    
    const [taskCount] = await db
      .select({ count: count() })
      .from(userTasks)
      .where(eq(userTasks.userId, userId));

    const [referralCount] = await db
      .select({ count: count() })
      .from(referrals)
      .where(eq(referrals.referrerId, userId));

    return {
      points: user?.points || 0,
      level: user?.level || 1,
      completedTasks: taskCount.count,
      referrals: referralCount.count,
    };
  }

  // Leaderboard
  async getLeaderboard(limit: number = 10): Promise<Array<User & { rank: number }>> {
    const usersWithRanks = await db
      .select()
      .from(users)
      .orderBy(desc(users.points))
      .limit(limit);

    return usersWithRanks.map((user, index) => ({
      ...user,
      rank: index + 1,
    }));
  }

  // Referral operations
  async createReferral(referral: InsertReferral): Promise<Referral> {
    const [newReferral] = await db
      .insert(referrals)
      .values(referral)
      .returning();

    // Award points to referrer
    await db
      .update(users)
      .set({
        points: sql`${users.points} + ${referral.pointsEarned}`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, referral.referrerId));

    return newReferral;
  }

  async getUserReferrals(userId: string): Promise<Referral[]> {
    return await db
      .select()
      .from(referrals)
      .where(eq(referrals.referrerId, userId))
      .orderBy(desc(referrals.createdAt));
  }

  async generateReferralCode(userId: string): Promise<string> {
    const referralCode = `GEO${userId.slice(-6).toUpperCase()}`;
    
    await db
      .update(users)
      .set({ referralCode })
      .where(eq(users.id, userId));
    
    return referralCode;
  }
}

export const storage = new DatabaseStorage();
