import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Navigation } from "@/components/navigation";
import { StatsCard } from "@/components/stats-card";
import { TaskCard } from "@/components/task-card";
import { WalletConnector } from "@/components/wallet-connector";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";

interface UserStats {
  points: number;
  level: number;
  completedTasks: number;
  referrals: number;
}

interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  points: number;
  icon: string;
  color: string;
  duration?: string;
  isCompleted: boolean;
}

interface LeaderboardUser {
  id: string;
  firstName?: string;
  lastName?: string;
  points: number;
  rank: number;
}

interface ReferralTier {
  currentTier: number;
  referralCount: number;
  currentBonus: number;
  nextTierAt: number;
  nextTierBonus: number;
}

export default function Dashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: userStats, isLoading: statsLoading } = useQuery<UserStats>({
    queryKey: ["/api/user/stats"],
    retry: false,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
    retry: false,
  });

  const { data: leaderboard = [] } = useQuery<LeaderboardUser[]>({
    queryKey: ["/api/leaderboard"],
    retry: false,
  });

  const { data: referralTier } = useQuery<ReferralTier>({
    queryKey: ["/api/user/referral-tier"],
    retry: false,
  });

  const completeTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      await apiRequest("POST", `/api/tasks/${taskId}/complete`);
    },
    onSuccess: () => {
      toast({
        title: "Task Completed!",
        description: "You've earned points for completing this task.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/stats"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to complete task",
        variant: "destructive",
      });
    },
  });

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [user, authLoading, toast]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const availableTasks = tasks.filter(task => !task.isCompleted).slice(0, 4);
  const topUsers = leaderboard.slice(0, 5);

  const handleCompleteTask = (taskId: string) => {
    completeTaskMutation.mutate(taskId);
  };

  const handleCopyReferral = () => {
    if (user.referralCode) {
      const referralUrl = `${window.location.origin}?ref=${user.referralCode}`;
      navigator.clipboard.writeText(referralUrl);
      toast({
        title: "Referral Link Copied!",
        description: "Share this link with your friends to earn rewards.",
      });
    }
  };

  const handleShareReferral = () => {
    if (user.referralCode) {
      const referralUrl = `${window.location.origin}?ref=${user.referralCode}`;
      if (navigator.share) {
        navigator.share({
          title: "Join GeoDrop",
          text: "Join me on GeoDrop and earn crypto rewards!",
          url: referralUrl,
        });
      } else {
        handleCopyReferral();
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-gray-900">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2" data-testid="text-welcome">
            Welcome back, {user.firstName || 'User'}!
          </h1>
          <p className="text-muted-foreground">Complete tasks to earn points and climb the leaderboard</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Total Points"
            value={userStats?.points?.toLocaleString() || "0"}
            icon="fas fa-star"
            color="from-yellow-400 to-orange-500"
            textColor="text-yellow-400"
            change="+0 this week"
            data-testid="card-points"
          />
          <StatsCard
            title="Tasks Done"
            value={userStats?.completedTasks?.toString() || "0"}
            icon="fas fa-check-circle"
            color="from-green-400 to-green-600"
            textColor="text-green-400"
            change="+0 this week"
            data-testid="card-tasks"
          />
          <StatsCard
            title="Global Rank"
            value="#--"
            icon="fas fa-trophy"
            color="from-purple-400 to-purple-600"
            textColor="text-purple-400"
            change="-- positions"
            data-testid="card-rank"
          />
          <StatsCard
            title="Referrals"
            value={userStats?.referrals?.toString() || "0"}
            icon="fas fa-users"
            color="from-blue-400 to-blue-600"
            textColor="text-blue-400"
            change="+0 this week"
            data-testid="card-referrals"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Available Tasks */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Available Tasks</h2>
              <div className="flex space-x-2">
                <Button size="sm" className="bg-primary text-primary-foreground" data-testid="filter-all">
                  All
                </Button>
                <Button variant="secondary" size="sm" data-testid="filter-social">
                  Social
                </Button>
                <Button variant="secondary" size="sm" data-testid="filter-referral">
                  Referral
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              {tasksLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : availableTasks.length > 0 ? (
                availableTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onComplete={() => handleCompleteTask(task.id)}
                    isLoading={completeTaskMutation.isPending}
                    data-testid={`task-${task.id}`}
                  />
                ))
              ) : (
                <Card className="glass-card">
                  <CardContent className="p-8 text-center">
                    <i className="fas fa-tasks text-4xl text-muted-foreground mb-4"></i>
                    <h3 className="text-lg font-semibold mb-2">No Tasks Available</h3>
                    <p className="text-muted-foreground">All tasks have been completed! Check back later for more.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Wallet Connection */}
            <WalletConnector />

            {/* Progress Card */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Your Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-muted-foreground">Level Progress</span>
                    <span className="text-sm font-medium" data-testid="text-level">
                      Level {userStats?.level || 1}
                    </span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-3">
                    <div className="progress-bar h-3 rounded-full" style={{ width: "0%" }}></div>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>{userStats?.points || 0} XP</span>
                    <span>1,000 XP</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Leaderboard Preview */}
            <Card className="glass-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg">Top Performers</CardTitle>
                <Button variant="link" size="sm" className="text-primary p-0 h-auto" data-testid="link-leaderboard">
                  View All
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {topUsers.length > 0 ? (
                  topUsers.map((user, index) => (
                    <div key={user.id} className="flex items-center space-x-3" data-testid={`leaderboard-${index}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                        index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600' :
                        index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-500' :
                        index === 2 ? 'bg-gradient-to-br from-orange-400 to-orange-600' :
                        'bg-gray-600'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-xs font-semibold text-white">
                          {(user.firstName?.[0] || '') + (user.lastName?.[0] || '')}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium">
                          {user.firstName || user.lastName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Anonymous'}
                        </div>
                        <div className="text-xs text-muted-foreground">{user.points.toLocaleString()} points</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground">No leaderboard data available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Enhanced Referral Card */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Invite Friends</span>
                  {referralTier && (
                    <div className="flex items-center space-x-1">
                      <i className="fas fa-crown text-yellow-400 text-sm"></i>
                      <span className="text-sm font-medium text-yellow-400">
                        Tier {referralTier.currentTier}
                      </span>
                    </div>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {referralTier && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Current Reward</span>
                      <span className="text-sm font-medium text-green-400">
                        {referralTier.currentBonus.toLocaleString()} points
                      </span>
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-muted-foreground">Progress to Next Tier</span>
                        <span className="text-sm font-medium">
                          {referralTier.referralCount} / {referralTier.nextTierAt}
                        </span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-green-400 to-green-600 h-2 rounded-full" 
                          style={{ 
                            width: `${Math.min((referralTier.referralCount / referralTier.nextTierAt) * 100, 100)}%` 
                          }}
                        ></div>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Next tier: {referralTier.nextTierBonus.toLocaleString()} points per referral
                      </div>
                    </div>
                  </div>
                )}
                
                <p className="text-sm text-muted-foreground">
                  {referralTier ? 
                    `Tier ${referralTier.currentTier} - Earn ${referralTier.currentBonus.toLocaleString()} points per referral!` : 
                    'Earn points for each friend who joins!'
                  }
                </p>
                
                {user.referralCode && (
                  <>
                    <div className="flex items-center space-x-2 p-3 bg-secondary rounded-lg">
                      <code className="flex-1 text-xs text-muted-foreground" data-testid="text-referral-code">
                        {window.location.origin}?ref={user.referralCode}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 h-auto text-primary hover:text-primary/80"
                        onClick={handleCopyReferral}
                        data-testid="button-copy-referral"
                      >
                        <i className="fas fa-copy"></i>
                      </Button>
                    </div>
                    
                    <Button
                      className="w-full bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
                      onClick={handleShareReferral}
                      data-testid="button-share-referral"
                    >
                      <i className="fas fa-share mr-2"></i>
                      Share Link & Earn {referralTier?.currentBonus.toLocaleString() || '1,000'} Points
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 md:hidden glass-card border-t border-border">
        <div className="flex items-center justify-around py-3">
          <a href="/" className="flex flex-col items-center space-y-1 text-primary" data-testid="nav-home">
            <i className="fas fa-home text-lg"></i>
            <span className="text-xs">Home</span>
          </a>
          <a href="/tasks" className="flex flex-col items-center space-y-1 text-muted-foreground" data-testid="nav-tasks">
            <i className="fas fa-tasks text-lg"></i>
            <span className="text-xs">Tasks</span>
          </a>
          <a href="/leaderboard" className="flex flex-col items-center space-y-1 text-muted-foreground" data-testid="nav-leaderboard">
            <i className="fas fa-trophy text-lg"></i>
            <span className="text-xs">Ranking</span>
          </a>
          <a href="#" className="flex flex-col items-center space-y-1 text-muted-foreground" data-testid="nav-rewards">
            <i className="fas fa-gift text-lg"></i>
            <span className="text-xs">Rewards</span>
          </a>
          <a href="#" className="flex flex-col items-center space-y-1 text-muted-foreground" data-testid="nav-profile">
            <i className="fas fa-user text-lg"></i>
            <span className="text-xs">Profile</span>
          </a>
        </div>
      </div>
    </div>
  );
}
