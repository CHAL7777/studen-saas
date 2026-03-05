import { auth } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { AssignmentItem } from "@/components/assignments/assignment-item";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Brain,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Flame,
  Lightbulb,
  Plus,
  TrendingUp,
} from "lucide-react";
import { endOfDay, endOfWeek, format, startOfDay, startOfWeek } from "date-fns";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";
import { BackButton } from "@/components/navigation/back-button";

type Recommendation = {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  tone: "critical" | "focus" | "growth";
};

type AssignmentWithSubject = Prisma.AssignmentGetPayload<{
  include: { subject: true };
}>;

export default async function AssignmentsPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/");

  const assignments: AssignmentWithSubject[] = await db.assignment.findMany({
    where: { userId },
    include: { subject: true },
    orderBy: [{ completed: "asc" }, { dueDate: "asc" }, { updatedAt: "desc" }],
  });

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const completedCount = assignments.filter((item) => item.completed).length;
  const pendingCount = assignments.length - completedCount;
  const dueTodayCount = assignments.filter(
    (item) => !item.completed && item.dueDate >= todayStart && item.dueDate <= todayEnd
  ).length;
  const overdueCount = assignments.filter((item) => !item.completed && item.dueDate < todayStart).length;
  const dueThisWeekCount = assignments.filter(
    (item) => !item.completed && item.dueDate >= weekStart && item.dueDate <= weekEnd
  ).length;
  const highPriorityOpen = assignments.filter(
    (item) => !item.completed && item.priority === "HIGH"
  ).length;
  const completionRate = assignments.length === 0 ? 0 : Math.round((completedCount / assignments.length) * 100);
  const priorityQueue = assignments.filter((item) => !item.completed).slice(0, 5);
  const dueIn48HoursCount = assignments.filter((item) => {
    if (item.completed) return false;
    const dueInMilliseconds = item.dueDate.getTime() - now.getTime();
    return dueInMilliseconds >= 0 && dueInMilliseconds <= 48 * 60 * 60 * 1000;
  }).length;
  const loadIntensity = overdueCount * 3 + dueTodayCount * 2 + highPriorityOpen;
  const loadStatus = loadIntensity >= 10 ? "High Pressure" : loadIntensity >= 5 ? "Moderate" : "Balanced";

  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  const firstName =
    (typeof claims.firstName === "string" && claims.firstName) ||
    (typeof claims.given_name === "string" && claims.given_name) ||
    "there";

  const recommendations: Recommendation[] = [];

  if (overdueCount > 0) {
    recommendations.push({
      id: "clear-overdue",
      title: "Clear overdue tasks first",
      description: `${overdueCount} assignment${overdueCount > 1 ? "s are" : " is"} overdue and needs attention.`,
      href: "/assignments",
      cta: "Resolve Overdue",
      tone: "critical",
    });
  }

  if (highPriorityOpen > 0) {
    recommendations.push({
      id: "high-priority",
      title: "Handle high-priority work early",
      description: `${highPriorityOpen} high-priority assignment${highPriorityOpen > 1 ? "s are" : " is"} still open.`,
      href: "/assignments",
      cta: "Review Priority",
      tone: "focus",
    });
  }

  if (dueThisWeekCount >= 4) {
    recommendations.push({
      id: "week-load",
      title: "Time-block this week’s workload",
      description: `${dueThisWeekCount} assignments are due this week. Plan concentrated sessions.`,
      href: "/study-planner",
      cta: "Open Planner",
      tone: "growth",
    });
  }

  if (completionRate >= 75 && overdueCount === 0) {
    recommendations.push({
      id: "momentum",
      title: "You are in a strong flow",
      description: `${completionRate}% completion with no overdue items. Keep up the rhythm.`,
      href: "/assignments/new",
      cta: "Add Next Task",
      tone: "growth",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "steady",
      title: "Keep execution consistent",
      description: "Your assignment load looks stable. Maintain daily progress.",
      href: "/assignments/new",
      cta: "Create Task",
      tone: "focus",
    });
  }

  const topRecommendations = recommendations.slice(0, 3);

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/dashboard" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-border/70 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(35rem_18rem_at_6%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(28rem_16rem_at_100%_0%,oklch(0.62_0.1_166/.18),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Flame className="h-3 w-3" />
                  Premium Task Ops
                </Badge>
                <Badge variant="outline">{format(now, "EEE, MMM d")}</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Execution Board, {firstName}</h1>
              <p className="text-sm text-muted-foreground">
                Focus on urgent items first and keep daily completion momentum.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{pendingCount} open</Badge>
                <Badge variant="secondary">{dueTodayCount} due today</Badge>
                <Badge variant="secondary">{highPriorityOpen} high priority</Badge>
                <Badge variant="secondary">{completionRate}% completion</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/assignments/new">
                  <Plus className="mr-2 h-4 w-4" />
                  New Assignment
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Brain className="mr-2 h-4 w-4" />
                  Plan With AI
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </MotionHoverLift>

      <MotionStagger className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-5">
        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">All</CardTitle>
                <Clock3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{assignments.length}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{pendingCount}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{completedCount}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Due / Overdue</CardTitle>
                <CircleAlert className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-2xl font-bold">{dueTodayCount} / {overdueCount}</p>
                <p className="text-xs text-muted-foreground">today / overdue</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completion</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-2xl font-bold">{completionRate}%</p>
                <Progress value={completionRate} className="h-2" />
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionStagger className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <MotionStaggerItem className="lg:col-span-2">
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  Adaptive Recommendations
                </CardTitle>
                <Badge variant="outline">Action Plan</Badge>
              </CardHeader>
              <CardContent className="space-y-2 sm:space-y-3">
                {topRecommendations.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/60 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {item.tone === "critical" ? (
                          <AlertCircle className="h-4 w-4 text-destructive" />
                        ) : item.tone === "focus" ? (
                          <Flame className="h-4 w-4 text-primary" />
                        ) : (
                          <TrendingUp className="h-4 w-4 text-accent-foreground" />
                        )}
                        <p className="text-sm font-semibold">{item.title}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={item.href}>
                        {item.cta}
                        <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-primary" />
                  Execution Signals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Load</p>
                    <p className="text-sm font-semibold">{loadStatus}</p>
                  </div>
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Due 48h</p>
                    <p className="text-sm font-semibold">{dueIn48HoursCount}</p>
                  </div>
                </div>
                <div className="rounded-lg border p-2.5 sm:p-3">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-primary" />
                    <p className="text-sm font-medium">Priority Queue</p>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Tackle this ordered queue first for highest impact.
                  </p>
                </div>
                {priorityQueue.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No pending assignments. Great job.</p>
                ) : (
                  <div className="space-y-2.5 sm:space-y-3">
                    {priorityQueue.map((item) => (
                      <div key={item.id} className="rounded-lg border p-2.5 sm:p-3">
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.subject.name}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <Badge variant="outline">{item.priority.toLowerCase()}</Badge>
                          <p className="text-xs text-muted-foreground">{format(item.dueDate, "MMM d")}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionHoverLift>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-primary" />
              Assignment Stream
            </CardTitle>
            <Badge variant="outline">{pendingCount} pending tasks</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {assignments.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">
                No assignments yet. Create your first one to get started.
              </p>
            ) : (
              <MotionStagger className="space-y-3">
                {assignments.map((item) => (
                  <MotionStaggerItem key={item.id}>
                    <AssignmentItem
                      id={item.id}
                      title={item.title}
                      completed={item.completed}
                      subjectName={item.subject.name}
                    />
                  </MotionStaggerItem>
                ))}
              </MotionStagger>
            )}
          </CardContent>
        </Card>
      </MotionHoverLift>
    </MotionPage>
  );
}
