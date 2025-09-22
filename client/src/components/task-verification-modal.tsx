import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Task, TaskVerification } from "@shared/schema";

// Verification form schemas for different verification types
const socialVerificationSchema = z.object({
  username: z.string().min(1, "Username is required"),
  platform: z.string(),
});

const discordVerificationSchema = z.object({
  username: z.string().min(1, "Discord username is required"),
});

const telegramVerificationSchema = z.object({
  username: z.string().min(1, "Telegram username is required"),
});

const manualVerificationSchema = z.object({
  proof: z.string().min(10, "Please provide detailed proof of completion"),
  additionalInfo: z.string().optional(),
});

type VerificationFormData = {
  username?: string;
  platform?: string;
  proof?: string;
  additionalInfo?: string;
};

interface TaskVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task;
  onVerificationStart: () => void;
  existingVerification?: TaskVerification;
}

export function TaskVerificationModal({
  isOpen,
  onClose,
  task,
  onVerificationStart,
  existingVerification,
}: TaskVerificationModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Get appropriate schema based on verification type
  const getSchema = () => {
    switch (task.verificationType) {
      case "social":
        return socialVerificationSchema;
      case "discord":
        return discordVerificationSchema;
      case "telegram":
        return telegramVerificationSchema;
      case "manual":
        return manualVerificationSchema;
      default:
        return z.object({});
    }
  };

  const form = useForm<VerificationFormData>({
    resolver: zodResolver(getSchema()),
    defaultValues: {},
  });

  const handleSubmit = async (data: VerificationFormData) => {
    setIsSubmitting(true);
    try {
      let verificationData = {};
      
      // Prepare verification data based on type
      switch (task.verificationType) {
        case "social":
          verificationData = {
            username: data.username,
            platform: (task.verificationData as any)?.platform || "unknown",
          };
          break;
        case "discord":
        case "telegram":
          verificationData = {
            username: data.username,
          };
          break;
        case "manual":
          verificationData = {
            proof: data.proof,
            additionalInfo: data.additionalInfo,
          };
          break;
      }

      const response = await apiRequest(`/api/tasks/${task.id}/verify`, "POST", {
        verificationData,
      });

      if (response.ok) {
        toast({
          title: "Verification Submitted",
          description: "Your verification request has been submitted successfully.",
        });
        onVerificationStart();
        onClose();
      } else {
        const error = await response.json();
        toast({
          title: "Verification Failed",
          description: error.message || "Failed to submit verification",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Verification submission error:", error);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderVerificationForm = () => {
    switch (task.verificationType) {
      case "social":
        return (
          <>
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Your {(task.verificationData as any)?.platform || "Social Media"} Username
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={`Enter your ${(task.verificationData as any)?.platform || "social media"} username`}
                      {...field}
                      data-testid="input-verification-username"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );

      case "discord":
        return (
          <>
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Discord Username</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter your Discord username (e.g., username#1234)"
                      {...field}
                      data-testid="input-discord-username"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );

      case "telegram":
        return (
          <>
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Telegram Username</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter your Telegram username (e.g., @username)"
                      {...field}
                      data-testid="input-telegram-username"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );

      case "manual":
        return (
          <>
            <FormField
              control={form.control}
              name="proof"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Proof of Completion</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Provide detailed proof that you completed this task (e.g., screenshot URL, description of what you did)"
                      {...field}
                      data-testid="textarea-verification-proof"
                      rows={4}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="additionalInfo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Additional Information (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any additional information that might help with verification"
                      {...field}
                      data-testid="textarea-additional-info"
                      rows={2}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );

      default:
        return <p>No verification required for this task.</p>;
    }
  };

  const getVerificationStatus = () => {
    if (!existingVerification) return null;
    
    switch (existingVerification.status) {
      case "pending":
        return (
          <div className="bg-yellow-500/10 text-yellow-400 p-4 rounded-lg mb-4">
            <div className="flex items-center space-x-2">
              <i className="fas fa-clock"></i>
              <span>Verification is pending review. Please check back later.</span>
            </div>
          </div>
        );
      case "verified":
        return (
          <div className="bg-green-500/10 text-green-400 p-4 rounded-lg mb-4">
            <div className="flex items-center space-x-2">
              <i className="fas fa-check-circle"></i>
              <span>Verification completed successfully! You can now claim your reward.</span>
            </div>
          </div>
        );
      case "failed":
        return (
          <div className="bg-red-500/10 text-red-400 p-4 rounded-lg mb-4">
            <div className="flex items-center space-x-2">
              <i className="fas fa-times-circle"></i>
              <div>
                <span>Verification failed.</span>
                {existingVerification.failureReason && (
                  <p className="text-sm mt-1">Reason: {existingVerification.failureReason}</p>
                )}
                <p className="text-sm mt-1">You can submit a new verification request.</p>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const canSubmitVerification = () => {
    if (!existingVerification) return true;
    return existingVerification.status === "failed"; // Allow resubmission if verification failed
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card border-0" data-testid="modal-task-verification">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <i className={`${task.icon} text-lg`}></i>
            <span>Verify Task Completion</span>
          </DialogTitle>
          <DialogDescription>
            {task.verificationInstructions || "Please provide the required information to verify task completion."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {getVerificationStatus()}
          
          {canSubmitVerification() && (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                {renderVerificationForm()}
                
                <div className="flex justify-end space-x-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    data-testid="button-verification-cancel"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    data-testid="button-verification-submit"
                  >
                    {isSubmitting ? (
                      <>
                        <i className="fas fa-spinner fa-spin mr-2"></i>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-check mr-2"></i>
                        Submit Verification
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}