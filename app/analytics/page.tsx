import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { OverviewChart } from "@/app/analytics/overview-chart";
import { startOfDay, subDays, format } from "date-fns";
import { BackButton } from "@/components/navigation/back-button";

export default async function AnalyticsPage() {
  const { userId } = await auth();
  if (!userId) return null;

  // 1. Get Assignment Stats
  const [totalAssignments, completedAssignments] = await Promise.all([
    db.assignment.count({ where: { userId } }),
    db.assignment.count({ where: { userId, completed: true } }),
  ]);

  const completionRate = totalAssignments > 0 
    ? Math.round((completedAssignments / totalAssignments) * 100) 
    : 0;

  // 2. Fetch Real Study Logs for the last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = subDays(new Date(), i);
    return startOfDay(date);
  }).reverse();

  const logs: { createdAt: Date; duration: number }[] = await db.studyLog.findMany({
    where: {
      userId,
      createdAt: { gte: last7Days[0] },
    },
    select: {
      createdAt: true,
      duration: true,
    },
  });

  // 3. Format data for Recharts
  const chartData = last7Days.map((day) => {
    const dayTotal = logs
      .filter((log) => startOfDay(new Date(log.createdAt)).getTime() === day.getTime())
      .reduce((acc, curr) => acc + curr.duration, 0);

    return {
      name: format(day, "EEE"),
      total: dayTotal, // total minutes studied that day
    };
  });

  return (
    <div className="p-6 space-y-8">
      <BackButton fallbackHref="/dashboard" />
      <h1 className="text-3xl font-bold tracking-tight">Academic Insights</h1>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Completion Card */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Assignment Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{completionRate}%</span>
              <span className="text-sm text-muted-foreground">Done</span>
            </div>
            <Progress value={completionRate} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {completedAssignments} of {totalAssignments} tasks completed
            </p>
          </CardContent>
        </Card>

        {/* Weekly Velocity Card */}
        <Card className="col-span-1 md:col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Study Velocity (Minutes)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <OverviewChart data={chartData} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
