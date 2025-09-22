import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertTaskSchema, insertUserTaskSchema, insertReferralSchema, users } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User stats
  app.get('/api/user/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });

  // Update wallet address
  app.post('/api/user/wallet', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { walletAddress } = req.body;
      
      if (!walletAddress) {
        return res.status(400).json({ message: "Wallet address is required" });
      }
      
      const updatedUser = await storage.updateWalletAddress(userId, walletAddress);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating wallet address:", error);
      res.status(500).json({ message: "Failed to update wallet address" });
    }
  });

  // Get tasks
  app.get('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tasks = await storage.getTasks();
      
      // Check completion status for each task
      const tasksWithStatus = await Promise.all(
        tasks.map(async (task) => {
          const isCompleted = await storage.isTaskCompleted(userId, task.id);
          return { ...task, isCompleted };
        })
      );
      
      res.json(tasksWithStatus);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  // Complete task
  app.post('/api/tasks/:taskId/complete', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { taskId } = req.params;
      
      // Check if task exists
      const task = await storage.getTask(taskId);
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }
      
      // Check if already completed
      const isCompleted = await storage.isTaskCompleted(userId, taskId);
      if (isCompleted) {
        return res.status(400).json({ message: "Task already completed" });
      }
      
      // Complete the task
      const userTask = await storage.completeTask({
        userId,
        taskId,
        pointsEarned: task.points,
      });
      
      res.json({ message: "Task completed successfully", userTask });
    } catch (error) {
      console.error("Error completing task:", error);
      res.status(500).json({ message: "Failed to complete task" });
    }
  });

  // Get user completed tasks
  app.get('/api/user/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userTasks = await storage.getUserTasks(userId);
      res.json(userTasks);
    } catch (error) {
      console.error("Error fetching user tasks:", error);
      res.status(500).json({ message: "Failed to fetch user tasks" });
    }
  });

  // Get leaderboard
  app.get('/api/leaderboard', isAuthenticated, async (req: any, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const leaderboard = await storage.getLeaderboard(limit);
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Get user referrals
  app.get('/api/user/referrals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const referrals = await storage.getUserReferrals(userId);
      res.json(referrals);
    } catch (error) {
      console.error("Error fetching referrals:", error);
      res.status(500).json({ message: "Failed to fetch referrals" });
    }
  });

  // Process referral
  app.post('/api/referrals/process', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { referrerCode } = req.body;
      
      if (!referrerCode) {
        return res.status(400).json({ message: "Referrer code is required" });
      }
      
      // Find referrer by code
      const [referrer] = await db
        .select()
        .from(users)
        .where(eq(users.referralCode, referrerCode));
      
      if (!referrer || referrer.id === userId) {
        return res.status(400).json({ message: "Invalid referrer code" });
      }
      
      // Create referral
      const referral = await storage.createReferral({
        referrerId: referrer.id,
        referredId: userId,
        pointsEarned: 1000,
      });
      
      res.json({ message: "Referral processed successfully", referral });
    } catch (error) {
      console.error("Error processing referral:", error);
      res.status(500).json({ message: "Failed to process referral" });
    }
  });

  // Create default tasks (for initial setup)
  app.post('/api/admin/seed-tasks', async (req, res) => {
    try {
      const defaultTasks = [
        {
          title: "Follow @GeoDrop on Twitter",
          description: "Follow our official Twitter account and stay updated with the latest news",
          category: "social" as const,
          points: 250,
          icon: "fab fa-twitter",
          color: "from-blue-500 to-blue-600",
          duration: "2 min",
          url: "https://twitter.com/geodrop",
        },
        {
          title: "Share GeoDrop Post",
          description: "Share our latest Instagram post to your story and tag 3 friends",
          category: "social" as const,
          points: 500,
          icon: "fab fa-instagram",
          color: "from-pink-500 to-pink-600",
          duration: "5 min",
          url: "https://instagram.com/geodrop",
        },
        {
          title: "Join Discord Community",
          description: "Join our Discord server and introduce yourself in the #general channel",
          category: "community" as const,
          points: 300,
          icon: "fab fa-discord",
          color: "from-purple-500 to-purple-600",
          duration: "3 min",
          url: "https://discord.gg/geodrop",
        },
        {
          title: "Join Telegram Channel",
          description: "Join our official Telegram channel for updates and announcements",
          category: "community" as const,
          points: 200,
          icon: "fab fa-telegram",
          color: "from-blue-400 to-blue-500",
          duration: "2 min",
          url: "https://t.me/geodrop",
        },
        {
          title: "Refer 5 Friends",
          description: "Invite 5 friends to join GeoDrop using your referral link",
          category: "referral" as const,
          points: 1000,
          icon: "fas fa-users",
          color: "from-green-500 to-green-600",
          duration: "Ongoing",
        },
        {
          title: "Connect Phantom Wallet",
          description: "Connect your Phantom wallet to your GeoDrop account",
          category: "wallet" as const,
          points: 100,
          icon: "fas fa-wallet",
          color: "from-purple-400 to-purple-500",
          duration: "1 min",
        },
      ];

      for (const task of defaultTasks) {
        await storage.createTask(task);
      }

      res.json({ message: "Default tasks created successfully" });
    } catch (error) {
      console.error("Error seeding tasks:", error);
      res.status(500).json({ message: "Failed to seed tasks" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
