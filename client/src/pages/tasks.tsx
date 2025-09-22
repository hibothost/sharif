import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Navigation } from "@/components/navigation";
import { TaskCard } from "@/components/task-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";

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

export default function Tasks() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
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

  const categories = [
    { id: "all", label: "All" },
    { id: "social", label: "Social" },
    { id: "referral", label: "Referral" },
    { id: "community", label: "Community" },
    { id: "wallet", label: "Wallet" },
  ];

  const filteredTasks = selectedCategory === "all" 
    ? tasks 
    : tasks.filter(task => task.category === selectedCategory);

  const completedTasks = filteredTasks.filter(task => task.isCompleted);
  const availableTasks = filteredTasks.filter(task => !task.isCompleted);

  const handleCompleteTask = (taskId: string) => {
    completeTaskMutation.mutate(taskId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-gray-900">
      <Navigation />
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2" data-testid="page-title">
            Tasks & Challenges
          </h1>
          <p className="text-muted-foreground">
            Complete tasks to earn points and unlock rewards
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map((category) => (
            <Button
              key={category.id}
              variant={selectedCategory === category.id ? "default" : "secondary"}
              size="sm"
              onClick={() => setSelectedCategory(category.id)}
              data-testid={`filter-${category.id}`}
            >
              {category.label}
            </Button>
          ))}
        </div>

        {/* Task Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary" data-testid="stat-total-tasks">
                {tasks.length}
              </div>
              <div className="text-sm text-muted-foreground">Total Tasks</div>
            </CardContent>
          </Card>
          
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-400" data-testid="stat-completed-tasks">
                {completedTasks.length}
              </div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </CardContent>
          </Card>
          
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-400" data-testid="stat-available-tasks">
                {availableTasks.length}
              </div>
              <div className="text-sm text-muted-foreground">Available</div>
            </CardContent>
          </Card>
          
          <Card className="glass-card">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-400" data-testid="stat-total-points">
                {filteredTasks.reduce((acc, task) => task.isCompleted ? acc + task.points : acc, 0).toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">Points Earned</div>
            </CardContent>
          </Card>
        </div>

        {/* Available Tasks */}
        {availableTasks.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-bold mb-6 flex items-center">
              <i className="fas fa-play-circle text-primary mr-2"></i>
              Available Tasks
            </h2>
            
            <div className="space-y-4">
              {availableTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onComplete={() => handleCompleteTask(task.id)}
                  isLoading={completeTaskMutation.isPending}
                  data-testid={`task-available-${task.id}`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Completed Tasks */}
        {completedTasks.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-6 flex items-center">
              <i className="fas fa-check-circle text-green-400 mr-2"></i>
              Completed Tasks
            </h2>
            
            <div className="space-y-4">
              {completedTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onComplete={() => {}}
                  isLoading={false}
                  data-testid={`task-completed-${task.id}`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {tasksLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary"></div>
          </div>
        ) : filteredTasks.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="p-16 text-center">
              <i className="fas fa-tasks text-6xl text-muted-foreground mb-6"></i>
              <h3 className="text-2xl font-semibold mb-4">No Tasks Found</h3>
              <p className="text-muted-foreground mb-6">
                No tasks available for the selected category. Try selecting a different filter or check back later.
              </p>
              <Button
                onClick={() => setSelectedCategory("all")}
                data-testid="button-show-all-tasks"
              >
                Show All Tasks
              </Button>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 md:hidden glass-card border-t border-border">
        <div className="flex items-center justify-around py-3">
          <a href="/" className="flex flex-col items-center space-y-1 text-muted-foreground" data-testid="nav-home">
            <i className="fas fa-home text-lg"></i>
            <span className="text-xs">Home</span>
          </a>
          <a href="/tasks" className="flex flex-col items-center space-y-1 text-primary" data-testid="nav-tasks">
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
