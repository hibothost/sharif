import {
  users,
  tasks,
  userTasks,
  referrals,
  taskVerifications,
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
  getReferralTierInfo(userId: string): Promise<{
    currentTier: number;
    referralCount: number;
    currentBonus: number;
    nextTierAt: number;
    nextTierBonus: number;
  }>;
  
  // Task verification operations
  createVerificationRequest(userId: string, taskId: string, verificationData?: any): Promise<any>;
  getVerificationStatus(userId: string, taskId: string): Promise<any>;
  updateVerificationStatus(verificationId: string, status: string, verifiedAt?: Date, failureReason?: string): Promise<any>;
  completeVerifiedTask(userId: string, taskId: string, verificationId: string): Promise<UserTask>;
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

  // Calculate referral bonus based on tier system
  private calculateReferralBonus(referralCount: number): number {
    const baseReward = 1000;
    const bonusMultiplier = Math.floor(referralCount / 5); // Bonus every 5 referrals
    const tierBonus = bonusMultiplier * 500; // +500 points per tier
    return Math.min(baseReward + tierBonus, 3000); // Cap at 3000 points
  }

  // Referral operations
  async createReferral(referral: InsertReferral): Promise<Referral> {
    // Get current referral count for bonus calculation
    const [currentCount] = await db
      .select({ count: count() })
      .from(referrals)
      .where(eq(referrals.referrerId, referral.referrerId));

    // Calculate bonus points based on tier
    const bonusPoints = this.calculateReferralBonus(currentCount.count);
    
    // Create referral with calculated bonus
    const enhancedReferral = {
      ...referral,
      pointsEarned: bonusPoints,
    };

    const [newReferral] = await db
      .insert(referrals)
      .values(enhancedReferral)
      .returning();

    // Award points to referrer
    await db
      .update(users)
      .set({
        points: sql`${users.points} + ${bonusPoints}`,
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

  async getReferralTierInfo(userId: string): Promise<{
    currentTier: number;
    referralCount: number;
    currentBonus: number;
    nextTierAt: number;
    nextTierBonus: number;
  }> {
    const [referralCount] = await db
      .select({ count: count() })
      .from(referrals)
      .where(eq(referrals.referrerId, userId));

    const currentTier = Math.floor(referralCount.count / 5) + 1;
    const currentBonus = this.calculateReferralBonus(referralCount.count);
    const nextTierAt = Math.ceil(referralCount.count / 5) * 5;
    const nextTierBonus = this.calculateReferralBonus(nextTierAt);

    return {
      currentTier,
      referralCount: referralCount.count,
      currentBonus,
      nextTierAt: nextTierAt === referralCount.count ? nextTierAt + 5 : nextTierAt,
      nextTierBonus: nextTierAt === referralCount.count ? this.calculateReferralBonus(nextTierAt + 5) : nextTierBonus,
    };
  }

  // Task verification operations
  async createVerificationRequest(userId: string, taskId: string, verificationData?: any): Promise<any> {
    const [verification] = await db
      .insert(taskVerifications)
      .values({
        userId,
        taskId,
        status: "pending",
        verificationData,
      })
      .returning();
    
    return verification;
  }

  async getVerificationStatus(userId: string, taskId: string): Promise<any> {
    const [verification] = await db
      .select()
      .from(taskVerifications)
      .where(and(eq(taskVerifications.userId, userId), eq(taskVerifications.taskId, taskId)))
      .orderBy(desc(taskVerifications.attemptedAt))
      .limit(1);
    
    return verification;
  }

  async updateVerificationStatus(verificationId: string, status: string, verifiedAt?: Date, failureReason?: string): Promise<any> {
    const [verification] = await db
      .update(taskVerifications)
      .set({
        status: status as any,
        verifiedAt,
        failureReason,
      })
      .where(eq(taskVerifications.id, verificationId))
      .returning();
    
    return verification;
  }

  async completeVerifiedTask(userId: string, taskId: string, verificationId: string): Promise<UserTask> {
    // Get task points
    const task = await this.getTask(taskId);
    if (!task) {
      throw new Error("Task not found");
    }

    // Verify the verification is successful
    const verification = await db
      .select()
      .from(taskVerifications)
      .where(and(eq(taskVerifications.id, verificationId), eq(taskVerifications.status, "verified")))
      .limit(1);

    if (verification.length === 0) {
      throw new Error("Verification not found or not verified");
    }

    // Complete the task (similar to original completeTask but with verification check)
    const userTask = {
      userId,
      taskId,
      pointsEarned: task.points,
    };

    const [completedTask] = await db
      .insert(userTasks)
      .values(userTask)
      .returning();

    // Update user points
    await db
      .update(users)
      .set({
        points: sql`${users.points} + ${task.points}`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return completedTask;
  }
}

export const storage = new DatabaseStorage();
