import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

export function Navigation() {
  const { user } = useAuth();

  const getInitials = () => {
    if (user?.firstName || user?.lastName) {
      return (user.firstName?.[0] || '') + (user.lastName?.[0] || '');
    }
    return 'U';
  };

  return (
    <nav className="glass-card border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo Section */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-coins text-white text-lg"></i>
            </div>
            <span className="text-xl font-bold gradient-text" data-testid="app-logo">GeoDrop</span>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <a 
              href="/" 
              className="text-foreground hover:text-primary transition-colors"
              data-testid="nav-dashboard"
            >
              Dashboard
            </a>
            <a 
              href="/tasks" 
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="nav-tasks-link"
            >
              Tasks
            </a>
            <a 
              href="/leaderboard" 
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="nav-leaderboard-link"
            >
              Leaderboard
            </a>
            <a 
              href="#" 
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="nav-rewards-link"
            >
              Rewards
            </a>
          </div>
          
          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {/* Points Display */}
            {user && (
              <div className="hidden sm:flex items-center space-x-2 glass-card px-3 py-1 rounded-lg">
                <i className="fas fa-star text-yellow-400 text-sm"></i>
                <span className="text-sm font-medium" data-testid="nav-user-points">
                  {user.points?.toLocaleString() || '0'}
                </span>
              </div>
            )}
            
            {/* User Avatar */}
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-xs font-semibold text-white" data-testid="nav-user-avatar">
                {getInitials()}
              </span>
            </div>

            {/* Logout Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.location.href = '/api/logout'}
              className="text-muted-foreground hover:text-foreground"
              data-testid="button-logout"
            >
              <i className="fas fa-sign-out-alt"></i>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
