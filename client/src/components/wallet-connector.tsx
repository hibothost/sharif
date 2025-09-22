import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";

declare global {
  interface Window {
    solana?: {
      isPhantom?: boolean;
      connect: () => Promise<{ publicKey: { toString: () => string } }>;
      disconnect: () => Promise<void>;
      on: (event: string, callback: Function) => void;
      off: (event: string, callback: Function) => void;
      publicKey?: { toString: () => string };
      isConnected: boolean;
    };
  }
}

export function WalletConnector() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  const updateWalletMutation = useMutation({
    mutationFn: async (walletAddress: string) => {
      await apiRequest("POST", "/api/user/wallet", { walletAddress });
    },
    onSuccess: () => {
      toast({
        title: "Wallet Connected!",
        description: "Your Phantom wallet has been successfully connected.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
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
        description: error.message || "Failed to connect wallet",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    // Check if user already has a wallet connected
    if (user?.walletAddress) {
      setWalletAddress(user.walletAddress);
      setIsConnected(true);
    }

    // Check if Phantom is connected on page load
    if (window.solana?.isConnected && window.solana?.publicKey) {
      const address = window.solana.publicKey.toString();
      setWalletAddress(address);
      setIsConnected(true);
    }

    // Listen for account changes
    const handleAccountChanged = (publicKey: any) => {
      if (publicKey) {
        const address = publicKey.toString();
        setWalletAddress(address);
        setIsConnected(true);
      } else {
        setWalletAddress(null);
        setIsConnected(false);
      }
    };

    if (window.solana) {
      window.solana.on('accountChanged', handleAccountChanged);
    }

    return () => {
      if (window.solana) {
        window.solana.off('accountChanged', handleAccountChanged);
      }
    };
  }, [user]);

  const connectWallet = async () => {
    if (!window.solana) {
      toast({
        title: "Phantom Wallet Not Found",
        description: "Please install Phantom wallet extension to continue.",
        variant: "destructive",
      });
      window.open('https://phantom.app/', '_blank');
      return;
    }

    if (!window.solana.isPhantom) {
      toast({
        title: "Phantom Wallet Required",
        description: "Please use Phantom wallet for the best experience.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await window.solana.connect();
      const address = response.publicKey.toString();
      
      setWalletAddress(address);
      setIsConnected(true);
      
      // Update the wallet address in the backend
      updateWalletMutation.mutate(address);
    } catch (error) {
      console.error('Error connecting to Phantom wallet:', error);
      toast({
        title: "Connection Failed",
        description: "Failed to connect to Phantom wallet. Please try again.",
        variant: "destructive",
      });
    }
  };

  const disconnectWallet = async () => {
    if (window.solana) {
      try {
        await window.solana.disconnect();
        setWalletAddress(null);
        setIsConnected(false);
        
        toast({
          title: "Wallet Disconnected",
          description: "Your Phantom wallet has been disconnected.",
        });
      } catch (error) {
        console.error('Error disconnecting wallet:', error);
      }
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center">
          <i className="fas fa-wallet mr-2 text-primary"></i>
          Phantom Wallet
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isConnected && walletAddress ? (
          <>
            <div className="gradient-border rounded-lg">
              <div className="bg-card p-3 rounded-lg flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <i className="fas fa-wallet text-primary"></i>
                  <span className="text-sm font-medium" data-testid="wallet-address">
                    {formatAddress(walletAddress)}
                  </span>
                  <i className="fas fa-check-circle text-green-500 text-xs"></i>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={disconnectWallet}
                  className="text-muted-foreground hover:text-destructive p-1 h-auto"
                  data-testid="button-disconnect-wallet"
                >
                  <i className="fas fa-times"></i>
                </Button>
              </div>
            </div>
            <div className="text-xs text-green-500 flex items-center">
              <i className="fas fa-check-circle mr-1"></i>
              Wallet connected successfully
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Connect your Phantom wallet to earn crypto rewards and participate in airdrops.
            </p>
            <Button
              onClick={connectWallet}
              disabled={updateWalletMutation.isPending}
              className="w-full bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
              data-testid="button-connect-wallet"
            >
              {updateWalletMutation.isPending ? (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent mr-2"></div>
              ) : (
                <i className="fas fa-wallet mr-2"></i>
              )}
              Connect Phantom Wallet
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
