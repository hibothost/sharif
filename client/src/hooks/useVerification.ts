import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { TaskVerification } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

// Hook to start task verification
export function useStartVerification() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ taskId, verificationData }: { taskId: string; verificationData?: any }) => {
      const response = await apiRequest(`/api/tasks/${taskId}/verify`, "POST", {
        verificationData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to start verification");
      }

      return response.json();
    },
    onSuccess: (data, variables) => {
      toast({
        title: "Verification Started",
        description: "Your verification request has been submitted successfully.",
      });
      
      // Invalidate related queries
      queryClient.invalidateQueries({ 
        queryKey: ["/api/tasks", variables.taskId, "verification"] 
      });
      queryClient.invalidateQueries({ 
        queryKey: ["/api/tasks"] 
      });
    },
    onError: (error: any) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Failed to start verification",
        variant: "destructive",
      });
    },
  });
}

// Hook to get verification status
export function useVerificationStatus(taskId: string, enabled = true) {
  return useQuery<{ verification: TaskVerification }>({
    queryKey: ["/api/tasks", taskId, "verification"],
    enabled: enabled && !!taskId,
    retry: false, // Don't retry if no verification found
    meta: {
      errorMessage: "Failed to fetch verification status",
    },
  });
}

// Hook to complete verified task
export function useCompleteVerifiedTask() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (taskId: string) => {
      const response = await apiRequest(`/api/tasks/${taskId}/complete-verified`, "POST");

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to complete verified task");
      }

      return response.json();
    },
    onSuccess: (data, taskId) => {
      toast({
        title: "Task Completed!",
        description: `You've earned ${data.userTask?.pointsEarned || 0} points!`,
      });
      
      // Invalidate related queries to refresh the UI
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/tasks"] });
      queryClient.invalidateQueries({ 
        queryKey: ["/api/tasks", taskId, "verification"] 
      });
    },
    onError: (error: any) => {
      toast({
        title: "Completion Failed",
        description: error.message || "Failed to complete task",
        variant: "destructive",
      });
    },
  });
}

// Hook to check if verification is required and get verification status
export function useTaskVerificationInfo(taskId: string, verificationType: string) {
  const verificationQuery = useVerificationStatus(
    taskId, 
    verificationType !== "none" // Only fetch if verification is required
  );

  return {
    requiresVerification: verificationType !== "none",
    verificationType,
    verification: verificationQuery.data?.verification,
    isLoadingVerification: verificationQuery.isLoading,
    verificationError: verificationQuery.error,
    canCompleteDirectly: verificationType === "none",
    canStartVerification: !verificationQuery.data?.verification || 
                         verificationQuery.data.verification.status === "failed",
    canCompleteVerified: verificationQuery.data?.verification?.status === "verified",
    isPendingVerification: verificationQuery.data?.verification?.status === "pending",
    isVerificationFailed: verificationQuery.data?.verification?.status === "failed",
  };
}