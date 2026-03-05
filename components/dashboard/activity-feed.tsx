import { CheckCircle2, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface Activity {
  id: string;
  type: "assignment" | "study";
  title: string;
  description: string;
  timestamp: Date;
  color?: string;
}

export function ActivityFeed({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return <p className="text-sm text-muted-foreground italic">No recent activity found.</p>;
  }

  return (
    <div className="space-y-6">
      {activities.map((activity, idx) => (
        <div key={activity.id} className="relative flex gap-x-4">
          {/* Timeline Connector Line */}
          {idx !== activities.length - 1 && (
            <div className="absolute left-[15px] top-[30px] -bottom-[10px] w-px bg-border" />
          )}
          
          <div className={cn(
            "relative flex h-8 w-8 flex-none items-center justify-center rounded-full border bg-card",
            activity.type === "assignment" ? "text-primary" : "text-accent-foreground"
          )}>
            {activity.type === "assignment" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
          </div>

          <div className="flex-auto py-0.5">
            <div className="flex justify-between gap-x-4">
              <p className="text-sm font-medium leading-6 text-foreground">
                {activity.title}
              </p>
              <time className="flex-none py-0.5 text-xs text-muted-foreground">
                {formatDistanceToNow(activity.timestamp, { addSuffix: true })}
              </time>
            </div>
            <p className="text-xs leading-5 text-muted-foreground">
              {activity.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
