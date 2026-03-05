import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Flame,
  Lightbulb,
  Plus,
  Target,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { endOfWeek, format, startOfDay, startOfWeek } from "date-fns";
import Link from "next/link";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";
import { BackButton } from "@/components/navigation/back-button";

type RecommendationTone = "critical" | "focus" | "growth" | "positive";

type Recommendation = {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  tone: RecommendationTone;
};

export default async function DashboardPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/");

  const now = new Date();
  const today = startOfDay(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [
    subjectCount,
    totalAssignments,
    completedAssignments,
    pendingCount,
    overdueCount,
    dueThisWeekCount,
    upcomingExamCount,
    studyMinutesThisWeekAggregate,
    pendingAssignments,
    latestNotes,
    upcomingExams,
    recentAssignmentUpdates,
    recentStudyLogs,
  ] =
    await Promise.all([
      db.subject.count({ where: { userId } }),
      db.assignment.count({ where: { userId } }),
      db.assignment.count({ where: { userId, completed: true } }),
      db.assignment.count({ where: { userId, completed: false } }),
      db.assignment.count({ where: { userId, completed: false, dueDate: { lt: today } } }),
      db.assignment.count({
        where: { userId, completed: false, dueDate: { gte: weekStart, lte: weekEnd } },
      }),
      db.exam.count({ where: { userId, date: { gte: today } } }),
      db.studyLog.aggregate({
        where: { userId, createdAt: { gte: weekStart, lte: weekEnd } },
        _sum: { duration: true },
      }),
      db.assignment.findMany({
        where: { userId, completed: false },
        orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
        take: 6,
        include: { subject: true },
      }),
      db.note.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 6,
      }),
      db.exam.findMany({
        where: { userId, date: { gte: today } },
        orderBy: { date: "asc" },
        take: 6,
        include: { subject: true },
      }),
      db.assignment.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 4,
        include: { subject: true },
      }),
      db.studyLog.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 4,
        include: { subject: true },
      }),
    ]);

  const studyMinutesThisWeek = studyMinutesThisWeekAggregate._sum.duration ?? 0;
  const completionRate = totalAssignments === 0 ? 0 : Math.round((completedAssignments / totalAssignments) * 100);
  const focusTask = pendingAssignments[0];
  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  const firstName =
    (typeof claims.firstName === "string" && claims.firstName) ||
    (typeof claims.given_name === "string" && claims.given_name) ||
    "there";
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening";

  const recommendations: Recommendation[] = [];
  if (overdueCount > 0) {
    recommendations.push({
      id: "overdue",
      title: "Clear overdue assignments first",
      description: `${overdueCount} assignment${overdueCount > 1 ? "s are" : " is"} overdue. Finish at least one today.`,
      href: "/assignments",
      cta: "Open Tasks",
      tone: "critical",
    });
  }

  if (dueThisWeekCount >= 3) {
    recommendations.push({
      id: "week-plan",
      title: "Prioritize this week’s due dates",
      description: `${dueThisWeekCount} tasks are due this week. Time-block deep work sessions now.`,
      href: "/assignments",
      cta: "Plan Week",
      tone: "focus",
    });
  }

  if (upcomingExamCount > 0 && studyMinutesThisWeek < 150) {
    recommendations.push({
      id: "exam-prep",
      title: "Raise study minutes for exam prep",
      description: `You have ${upcomingExamCount} upcoming exam${upcomingExamCount > 1 ? "s" : ""} and ${studyMinutesThisWeek} minutes logged this week.`,
      href: "/exams",
      cta: "Prep Exams",
      tone: "growth",
    });
  }

  if (completionRate >= 75 && overdueCount === 0) {
    recommendations.push({
      id: "momentum",
      title: "Keep momentum going",
      description: `You are at ${completionRate}% completion with no overdue work. Keep the pace consistent.`,
      href: "/notes/new",
      cta: "Capture Notes",
      tone: "positive",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "steady",
      title: "Stay steady this week",
      description: "Your workload looks balanced. Keep daily consistency and protect your focus blocks.",
      href: "/study-planner",
      cta: "Open Planner",
      tone: "focus",
    });
  }

  const topRecommendations = recommendations.slice(0, 3);
  const workloadPressure = overdueCount * 3 + dueThisWeekCount * 2 + upcomingExamCount;
  const workloadLabel =
    workloadPressure >= 12 ? "High pressure" : workloadPressure >= 7 ? "Moderate pressure" : "Balanced load";

  const recentActivity = [
    ...recentAssignmentUpdates.map((assignment) => ({
      id: `assignment-${assignment.id}`,
      type: "assignment" as const,
      title: assignment.completed ? `Completed: ${assignment.title}` : `Updated: ${assignment.title}`,
      description: `${assignment.subject.name} • due ${format(assignment.dueDate, "MMM d")}`,
      timestamp: assignment.updatedAt,
    })),
    ...recentStudyLogs.map((log) => ({
      id: `study-${log.id}`,
      type: "study" as const,
      title: `Study Session: ${log.subject.name}`,
      description: `${log.duration} minutes logged`,
      timestamp: log.createdAt,
    })),
  ]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 6);

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-border/70 bg-card/75">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(35rem_20rem_at_5%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(30rem_20rem_at_100%_0%,oklch(0.62_0.1_166/.18),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Latest Overview</p>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {greeting}, {firstName}
              </h1>
              <p className="text-sm text-muted-foreground">
                {format(now, "EEEE, MMMM d")} • Here is your latest academic pulse and what to tackle next.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{pendingCount} pending tasks</Badge>
                <Badge variant="secondary">{upcomingExamCount} upcoming exams</Badge>
                <Badge variant="secondary">{studyMinutesThisWeek} min this week</Badge>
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
                <Link href="/notes/new">
                  <FileText className="mr-2 h-4 w-4" />
                  New Note
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/exams/new">
                  <CalendarDays className="mr-2 h-4 w-4" />
                  New Exam
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </MotionHoverLift>

      <MotionStagger className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Subjects</CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{subjectCount}</p>
                <p className="text-xs text-muted-foreground">active learning tracks</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Open Assignments</CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{pendingCount}</p>
                <p className="text-xs text-muted-foreground">{dueThisWeekCount} due this week</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Upcoming Exams</CardTitle>
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{upcomingExamCount}</p>
                <p className="text-xs text-muted-foreground">scheduled ahead</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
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
                <Badge variant="outline">Latest Priorities</Badge>
              </CardHeader>
              <CardContent className="space-y-2 sm:space-y-3">
                {topRecommendations.map((recommendation) => (
                  <div
                    key={recommendation.id}
                    className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/60 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {recommendation.tone === "critical" ? (
                          <TriangleAlert className="h-4 w-4 text-destructive" />
                        ) : recommendation.tone === "growth" ? (
                          <TrendingUp className="h-4 w-4 text-primary" />
                        ) : recommendation.tone === "positive" ? (
                          <CheckCircle2 className="h-4 w-4 text-accent-foreground" />
                        ) : (
                          <Target className="h-4 w-4 text-primary" />
                        )}
                        <p className="text-sm font-semibold">{recommendation.title}</p>
                        <Badge variant={recommendation.tone === "critical" ? "destructive" : "secondary"}>
                          {recommendation.tone}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{recommendation.description}</p>
                    </div>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={recommendation.href}>
                        {recommendation.cta}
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
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Weekly Pulse
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Workload pressure</span>
                    <span>{workloadLabel}</span>
                  </div>
                  <Progress value={Math.min(workloadPressure * 8, 100)} className="h-2" />
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Overdue</p>
                    <p className="text-lg font-bold">{overdueCount}</p>
                  </div>
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Due This Week</p>
                    <p className="text-lg font-bold">{dueThisWeekCount}</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  You logged {studyMinutesThisWeek} minutes of study this week.
                </p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionStagger className="grid gap-3 sm:gap-4 xl:grid-cols-3">
        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-primary" />
                  Focus Now
                </CardTitle>
              </CardHeader>
              <CardContent>
                {focusTask ? (
                  <div className="space-y-3 sm:space-y-4">
                    <div className="rounded-xl border border-primary/30 bg-primary/10 p-3 sm:p-4">
                      <p className="text-sm font-semibold">{focusTask.title}</p>
                      <p className="text-xs text-muted-foreground">{focusTask.subject.name}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <Badge variant="outline">Due {format(focusTask.dueDate, "EEE, MMM d")}</Badge>
                        <Button asChild size="sm" variant="ghost">
                          <Link href="/assignments">
                            Open
                            <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                      <div className="rounded-lg border p-2.5 sm:p-3">
                        <p className="text-xs text-muted-foreground">Overdue</p>
                        <p className="text-lg font-bold">{overdueCount}</p>
                      </div>
                      <div className="rounded-lg border p-2.5 sm:p-3">
                        <p className="text-xs text-muted-foreground">Study this week</p>
                        <p className="text-lg font-bold">{studyMinutesThisWeek}m</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No pending assignments. You are all caught up.</p>
                )}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Latest Assignments</CardTitle>
                <Link href="/assignments" className="text-sm text-primary hover:underline">
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                {pendingAssignments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No pending assignments.</p>
                ) : (
                  <MotionStagger className="space-y-3 sm:space-y-4">
                    {pendingAssignments.slice(0, 5).map((task) => (
                      <MotionStaggerItem key={task.id}>
                        <div className="flex items-center justify-between border-b pb-2">
                          <div>
                            <p className="font-medium">{task.title}</p>
                            <p className="text-xs text-muted-foreground">{task.subject.name}</p>
                          </div>
                          <Badge variant="outline">{format(task.dueDate, "MMM d")}</Badge>
                        </div>
                      </MotionStaggerItem>
                    ))}
                  </MotionStagger>
                )}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Latest Notes</CardTitle>
                <Link href="/notes" className="text-sm text-primary hover:underline">
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                {latestNotes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No notes created yet.</p>
                ) : (
                  <MotionStagger className="space-y-3 sm:space-y-4">
                    {latestNotes.slice(0, 5).map((note) => (
                      <MotionStaggerItem key={note.id}>
                        <div className="flex items-center gap-3 border-b pb-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{note.title}</p>
                            <p className="text-xs text-muted-foreground">Updated {format(note.updatedAt, "MMM d")}</p>
                          </div>
                          <Badge variant="outline">{format(note.updatedAt, "MMM d")}</Badge>
                        </div>
                      </MotionStaggerItem>
                    ))}
                  </MotionStagger>
                )}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionStagger className="grid gap-3 sm:gap-4 xl:grid-cols-3">
        <MotionStaggerItem className="xl:col-span-2">
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Latest Activity</CardTitle>
                <Badge variant="outline">
                  <Clock3 className="mr-1 h-3 w-3" />
                  Recent
                </Badge>
              </CardHeader>
              <CardContent>
                <ActivityFeed activities={recentActivity} />
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Upcoming Exams</CardTitle>
                <Link href="/exams" className="text-sm text-primary hover:underline">
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                {upcomingExams.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No upcoming exams.</p>
                ) : (
                  <MotionStagger className="space-y-3 sm:space-y-4">
                    {upcomingExams.slice(0, 5).map((exam) => (
                      <MotionStaggerItem key={exam.id}>
                        <div className="flex items-center justify-between border-b pb-2">
                          <div>
                            <p className="font-medium">{exam.title}</p>
                            <p className="text-xs text-muted-foreground">{exam.subject.name}</p>
                          </div>
                          <Badge variant="outline">{format(exam.date, "MMM d")}</Badge>
                        </div>
                      </MotionStaggerItem>
                    ))}
                  </MotionStagger>
                )}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>
    </MotionPage>
  );
}
