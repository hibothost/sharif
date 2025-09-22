import { Card, CardContent } from "@/components/ui/card";

interface StatsCardProps {
  title: string;
  value: string;
  icon: string;
  color: string;
  textColor: string;
  change: string;
  "data-testid"?: string;
}

export function StatsCard({ title, value, icon, color, textColor, change, ...props }: StatsCardProps) {
  return (
    <Card className="glass-card task-hover" {...props}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={`w-12 h-12 bg-gradient-to-br ${color} rounded-lg flex items-center justify-center`}>
            <i className={`${icon} text-white text-lg`}></i>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold ${textColor}`} data-testid={`${props["data-testid"]}-value`}>
              {value}
            </div>
            <div className="text-sm text-muted-foreground" data-testid={`${props["data-testid"]}-title`}>
              {title}
            </div>
          </div>
        </div>
        <div className="text-sm text-green-500">
          <i className="fas fa-arrow-up mr-1"></i>
          <span data-testid={`${props["data-testid"]}-change`}>{change}</span>
        </div>
      </CardContent>
    </Card>
  );
}
