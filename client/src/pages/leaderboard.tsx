import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navigation } from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LeaderboardUser {
  id: string;
  firstName?: string;
  lastName?: string;
  points: number;
  rank: number;
}

export default function Leaderboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery<LeaderboardUser[]>({
    queryKey: ["/api/leaderboard"],
    retry: false,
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

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <i className="fas fa-crown text-yellow-400 text-lg"></i>;
      case 2:
        return <i className="fas fa-medal text-gray-400 text-lg"></i>;
      case 3:
        return <i className="fas fa-award text-orange-400 text-lg"></i>;
      default:
        return <span className="text-lg font-bold text-muted-foreground">#{rank}</span>;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "from-yellow-400 to-yellow-600";
      case 2:
        return "from-gray-300 to-gray-500";
      case 3:
        return "from-orange-400 to-orange-600";
      default:
        return "from-gray-500 to-gray-700";
    }
  };

  const getDisplayName = (user: LeaderboardUser) => {
    if (user.firstName || user.lastName) {
      return `${user.firstName || ''} ${user.lastName || ''}`.trim();
    }
    return 'Anonymous User';
  };

  const getInitials = (user: LeaderboardUser) => {
    return (user.firstName?.[0] || '') + (user.lastName?.[0] || '');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-gray-900">
      <Navigation />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-2" data-testid="page-title">
            <i className="fas fa-trophy text-yellow-400 mr-3"></i>
            Leaderboard
          </h1>
          <p className="text-muted-foreground">
            See how you rank against other GeoDrop members
          </p>
        </div>

        {/* Top 3 Podium */}
        {leaderboard.length >= 3 && (
          <div className="mb-12">
            <div className="flex items-end justify-center space-x-4 mb-8">
              {/* 2nd Place */}
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-300 to-gray-500 rounded-full flex items-center justify-center mb-3 mx-auto">
                  <span className="text-lg font-bold text-white" data-testid="podium-2-initials">
                    {getInitials(leaderboard[1])}
                  </span>
                </div>
                <div className="w-24 h-16 bg-gradient-to-br from-gray-300 to-gray-500 rounded-t-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xl">2</span>
                </div>
                <h3 className="font-semibold mt-2" data-testid="podium-2-name">
                  {getDisplayName(leaderboard[1])}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="podium-2-points">
                  {leaderboard[1].points.toLocaleString()} pts
                </p>
              </div>

              {/* 1st Place */}
              <div className="text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mb-3 mx-auto relative">
                  <i className="fas fa-crown text-white text-lg absolute -top-4"></i>
                  <span className="text-xl font-bold text-white" data-testid="podium-1-initials">
                    {getInitials(leaderboard[0])}
                  </span>
                </div>
                <div className="w-28 h-20 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-t-lg flex items-center justify-center">
                  <span className="text-white font-bold text-2xl">1</span>
                </div>
                <h3 className="font-semibold mt-2" data-testid="podium-1-name">
                  {getDisplayName(leaderboard[0])}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="podium-1-points">
                  {leaderboard[0].points.toLocaleString()} pts
                </p>
              </div>

              {/* 3rd Place */}
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center mb-3 mx-auto">
                  <span className="text-lg font-bold text-white" data-testid="podium-3-initials">
                    {getInitials(leaderboard[2])}
                  </span>
                </div>
                <div className="w-24 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-t-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">3</span>
                </div>
                <h3 className="font-semibold mt-2" data-testid="podium-3-name">
                  {getDisplayName(leaderboard[2])}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="podium-3-points">
                  {leaderboard[2].points.toLocaleString()} pts
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Full Leaderboard */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <i className="fas fa-list-ol mr-2"></i>
              Full Rankings
            </CardTitle>
          </CardHeader>
          <CardContent>
            {leaderboardLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : leaderboard.length > 0 ? (
              <div className="space-y-3">
                {leaderboard.map((leaderUser, index) => (
                  <div
                    key={leaderUser.id}
                    className={`flex items-center space-x-4 p-4 rounded-lg transition-colors ${
                      leaderUser.id === user.id 
                        ? 'bg-primary/10 border border-primary/20' 
                        : 'hover:bg-secondary/50'
                    }`}
                    data-testid={`leaderboard-row-${index}`}
                  >
                    {/* Rank */}
                    <div className="flex items-center justify-center w-12">
                      {getRankIcon(leaderUser.rank)}
                    </div>

                    {/* Avatar */}
                    <div className={`w-12 h-12 bg-gradient-to-br ${getRankColor(leaderUser.rank)} rounded-full flex items-center justify-center flex-shrink-0`}>
                      <span className="text-sm font-semibold text-white" data-testid={`user-initials-${index}`}>
                        {getInitials(leaderUser)}
                      </span>
                    </div>

                    {/* User Info */}
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold" data-testid={`user-name-${index}`}>
                          {getDisplayName(leaderUser)}
                        </span>
                        {leaderUser.id === user.id && (
                          <span className="text-xs bg-primary px-2 py-1 rounded-full text-primary-foreground">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Rank #{leaderUser.rank}
                      </div>
                    </div>

                    {/* Points */}
                    <div className="text-right">
                      <div className="font-bold text-lg" data-testid={`user-points-${index}`}>
                        {leaderUser.points.toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">points</div>
                    </div>

                    {/* Trophy for top ranks */}
                    {leaderUser.rank <= 3 && (
                      <div className="ml-2">
                        {leaderUser.rank === 1 && <i className="fas fa-trophy text-yellow-400"></i>}
                        {leaderUser.rank === 2 && <i className="fas fa-medal text-gray-400"></i>}
                        {leaderUser.rank === 3 && <i className="fas fa-award text-orange-400"></i>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <i className="fas fa-users text-4xl text-muted-foreground mb-4"></i>
                <h3 className="text-lg font-semibold mb-2">No Rankings Available</h3>
                <p className="text-muted-foreground">
                  Complete some tasks to see your ranking on the leaderboard!
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 md:hidden glass-card border-t border-border">
        <div className="flex items-center justify-around py-3">
          <a href="/" className="flex flex-col items-center space-y-1 text-muted-foreground" data-testid="nav-home">
            <i className="fas fa-home text-lg"></i>
            <span className="text-xs">Home</span>
          </a>
          <a href="/tasks" className="flex flex-col items-center space-y-1 text-muted-foreground" data-testid="nav-tasks">
            <i className="fas fa-tasks text-lg"></i>
            <span className="text-xs">Tasks</span>
          </a>
          <a href="/leaderboard" className="flex flex-col items-center space-y-1 text-primary" data-testid="nav-leaderboard">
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
