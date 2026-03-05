import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) return null;

  // 1. Fetch latest completed assignments
  const recentAssignments = await db.assignment.findMany({
    where: { userId, completed: true },
    orderBy: { updatedAt: "desc" },
    take: 5,
    include: { subject: true }
  });

  // 2. Fetch latest study logs
  const recentLogs = await db.studyLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: { subject: true }
  });

  // 3. Normalize and Merge
  const activities = [
    ...recentAssignments.map(a => ({
      id: a.id,
      type: "assignment" as const,
      title: "Assignment Completed",
      description: `Finished ${a.title} for ${a.subject.name}`,
      timestamp: a.updatedAt,
    })),
    ...recentLogs.map(l => ({
      id: l.id,
      type: "study" as const,
      title: "Study Session",
      description: `Studied ${l.subject.name} for ${l.duration} minutes`,
      timestamp: l.createdAt,
    }))
  ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 5);

  return (
    <div className="p-6">
      {/* ... existing cards ... */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityFeed activities={activities} />
        </CardContent>
      </Card>
    </div>
  );
}
