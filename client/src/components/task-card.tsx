import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TaskVerificationModal } from "./task-verification-modal";
import { useTaskVerificationInfo, useCompleteVerifiedTask, useStartVerification } from "@/hooks/useVerification";
import { Task } from "@shared/schema";

interface TaskWithCompletion extends Task {
  isCompleted: boolean;
}

interface TaskCardProps {
  task: TaskWithCompletion;
  onComplete: () => void;
  isLoading: boolean;
  "data-testid"?: string;
}

export function TaskCard({ task, onComplete, isLoading, ...props }: TaskCardProps) {
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  
  // Get verification info for this task
  const verificationInfo = useTaskVerificationInfo(task.id, task.verificationType || "none");
  const completeVerifiedTaskMutation = useCompleteVerifiedTask();
  const startVerificationMutation = useStartVerification();

  const handleTaskAction = () => {
    // If task has a URL, open it first
    if (task.url) {
      window.open(task.url, '_blank');
    }

    if (verificationInfo.canCompleteDirectly) {
      // No verification needed - complete directly
      onComplete();
    } else if (verificationInfo.canStartVerification) {
      // Need to start verification process
      setShowVerificationModal(true);
    } else if (verificationInfo.canCompleteVerified) {
      // Verification completed - can claim reward
      completeVerifiedTaskMutation.mutate(task.id);
    }
  };

  const handleVerificationStart = () => {
    // Refresh verification info after starting verification
    verificationInfo.canStartVerification; // This will trigger a refetch
  };

  return (
    <Card 
      className={`glass-card task-hover ${task.isCompleted ? 'opacity-60' : ''}`} 
      {...props}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-4">
            <div className={`w-12 h-12 bg-gradient-to-br ${task.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
              <i className={`${task.icon} text-white text-lg`}></i>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-1" data-testid={`${props["data-testid"]}-title`}>
                {task.title}
              </h3>
              <p className="text-muted-foreground text-sm mb-3" data-testid={`${props["data-testid"]}-description`}>
                {task.description}
              </p>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1">
                  <i className="fas fa-star text-yellow-400 text-sm"></i>
                  <span className="text-sm font-medium text-yellow-400" data-testid={`${props["data-testid"]}-points`}>
                    +{task.points} points
                  </span>
                </div>
                {task.duration && (
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-clock text-muted-foreground text-sm"></i>
                    <span className="text-sm text-muted-foreground" data-testid={`${props["data-testid"]}-duration`}>
                      {task.duration}
                    </span>
                  </div>
                )}
                {task.isCompleted && (
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-check-circle text-green-500 text-sm"></i>
                    <span className="text-sm text-green-500">Completed</span>
                  </div>
                )}
                {verificationInfo.requiresVerification && !task.isCompleted && (
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-shield-alt text-blue-400 text-sm"></i>
                    <span className="text-sm text-blue-400">Requires Verification</span>
                  </div>
                )}
                {verificationInfo.isPendingVerification && (
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-clock text-yellow-400 text-sm"></i>
                    <span className="text-sm text-yellow-400">Verification Pending</span>
                  </div>
                )}
                {verificationInfo.isVerificationFailed && (
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-exclamation-triangle text-red-400 text-sm"></i>
                    <span className="text-sm text-red-400">Verification Failed</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {task.isCompleted ? (
            <div className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg text-sm font-medium">
              <i className="fas fa-check mr-1"></i>
              Done
            </div>
          ) : (
            <Button
              onClick={handleTaskAction}
              disabled={isLoading || completeVerifiedTaskMutation.isPending || verificationInfo.isLoadingVerification}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
              data-testid={`${props["data-testid"]}-complete-button`}
            >
              {(isLoading || completeVerifiedTaskMutation.isPending || verificationInfo.isLoadingVerification) ? (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></div>
              ) : verificationInfo.canCompleteVerified ? (
                <>
                  <i className="fas fa-gift mr-1"></i>
                  Claim Reward
                </>
              ) : verificationInfo.isPendingVerification ? (
                <>
                  <i className="fas fa-clock mr-1"></i>
                  Pending
                </>
              ) : verificationInfo.requiresVerification ? (
                <>
                  <i className="fas fa-shield-alt mr-1"></i>
                  Verify
                </>
              ) : (
                'Complete'
              )}
            </Button>
          )}
        </div>

        {/* Verification Modal */}
        <TaskVerificationModal
          isOpen={showVerificationModal}
          onClose={() => setShowVerificationModal(false)}
          task={task}
          onVerificationStart={handleVerificationStart}
          existingVerification={verificationInfo.verification}
        />
      </CardContent>
    </Card>
  );
}
