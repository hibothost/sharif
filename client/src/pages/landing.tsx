import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-gray-900">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <div className="flex items-center justify-center space-x-3 mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-primary to-purple-600 rounded-2xl flex items-center justify-center">
              <i className="fas fa-coins text-white text-2xl"></i>
            </div>
            <span className="text-4xl font-bold gradient-text">GeoDrop</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            Earn Crypto by
            <span className="gradient-text block">Completing Tasks</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join the ultimate airdrop platform where you complete simple tasks,
            earn points, and get rewarded with cryptocurrency tokens.
          </p>
          
          <Button
            size="lg"
            className="text-lg px-8 py-4 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90"
            onClick={() => window.location.href = '/api/login'}
            data-testid="button-login"
          >
            <i className="fas fa-rocket mr-2"></i>
            Get Started
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <Card className="glass-card border-border hover:border-primary/50 transition-colors">
            <CardContent className="p-6">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-tasks text-white text-lg"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Simple Tasks</h3>
              <p className="text-muted-foreground">
                Complete social media tasks, referrals, and community engagement activities.
              </p>
            </CardContent>
          </Card>
          
          <Card className="glass-card border-border hover:border-primary/50 transition-colors">
            <CardContent className="p-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-star text-white text-lg"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Earn Points</h3>
              <p className="text-muted-foreground">
                Accumulate points for every completed task and climb the leaderboard.
              </p>
            </CardContent>
          </Card>
          
          <Card className="glass-card border-border hover:border-primary/50 transition-colors">
            <CardContent className="p-6">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-wallet text-white text-lg"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Get Rewarded</h3>
              <p className="text-muted-foreground">
                Connect your Phantom wallet and receive cryptocurrency tokens as rewards.
              </p>
            </CardContent>
          </Card>
        </div>
        
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Earning?</h2>
          <p className="text-muted-foreground mb-8">
            Join thousands of users already earning crypto rewards on GeoDrop
          </p>
          <Button
            variant="outline"
            size="lg"
            className="border-primary text-primary hover:bg-primary hover:text-primary-foreground"
            onClick={() => window.location.href = '/api/login'}
            data-testid="button-join-now"
          >
            Join Now - It's Free
          </Button>
        </div>
      </div>
    </div>
  );
}
