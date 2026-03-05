import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { OverviewChart } from "@/app/analytics/overview-chart";
import { SubjectPieChart } from "@/app/analytics/subject-pie-chart";
import { BackButton } from "@/components/navigation/back-button";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";
import { format, startOfDay, subDays } from "date-fns";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Lightbulb,
  Sparkles,
  Target,
  TimerReset,
} from "lucide-react";

type ChartPoint = {
  name: string;
  total: number;
};

export default async function AnalyticsPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/");

  const now = new Date();
  const last7Days = Array.from({ length: 7 }, (_, index) => startOfDay(subDays(now, 6 - index)));
  const windowStart = last7Days[0];

  const [totalAssignments, completedAssignments, logs, subjects, upcomingExamCount, openAssignmentsCount] =
    await Promise.all([
      db.assignment.count({ where: { userId } }),
      db.assignment.count({ where: { userId, completed: true } }),
      db.studyLog.findMany({
        where: {
          userId,
          createdAt: { gte: windowStart },
        },
        select: {
          createdAt: true,
          duration: true,
          subjectId: true,
        },
      }),
      db.subject.findMany({
        where: { userId },
        include: { _count: { select: { assignments: true, exams: true } } },
        orderBy: { updatedAt: "desc" },
      }),
      db.exam.count({
        where: {
          userId,
          date: { gte: startOfDay(now) },
        },
      }),
      db.assignment.count({
        where: {
          userId,
          completed: false,
        },
      }),
    ]);

  const completionRate = totalAssignments > 0 ? Math.round((completedAssignments / totalAssignments) * 100) : 0;

  const dailyMinutes = new Map<string, number>();
  const studyMinutesBySubject = new Map<string, number>();

  logs.forEach((log) => {
    const dayKey = format(startOfDay(log.createdAt), "yyyy-MM-dd");
    dailyMinutes.set(dayKey, (dailyMinutes.get(dayKey) ?? 0) + log.duration);
    studyMinutesBySubject.set(log.subjectId, (studyMinutesBySubject.get(log.subjectId) ?? 0) + log.duration);
  });

  const chartData: ChartPoint[] = last7Days.map((day) => {
    const key = format(day, "yyyy-MM-dd");
    return {
      name: format(day, "EEE"),
      total: dailyMinutes.get(key) ?? 0,
    };
  });

  const totalStudyMinutes = chartData.reduce((sum, item) => sum + item.total, 0);
  const averageDailyMinutes = Math.round(totalStudyMinutes / 7);
  const activeDays = chartData.filter((item) => item.total > 0).length;
  const bestDayPoint = [...chartData].sort((a, b) => b.total - a.total)[0];

  let subjectChartData = subjects
    .map((subject) => ({
      name: subject.name,
      value: studyMinutesBySubject.get(subject.id) ?? 0,
      color: subject.color,
    }))
    .filter((subject) => subject.value > 0);

  if (subjectChartData.length === 0) {
    subjectChartData = subjects
      .map((subject) => ({
        name: subject.name,
        value: subject._count.assignments,
        color: subject.color,
      }))
      .filter((subject) => subject.value > 0);
  }

  const topSubject = [...subjectChartData].sort((a, b) => b.value - a.value)[0];
  const linkedSubjects = subjects.filter(
    (subject) => subject._count.assignments + subject._count.exams > 0
  ).length;
  const subjectCoverageScore = subjects.length === 0 ? 0 : Math.round((linkedSubjects / subjects.length) * 100);
  const momentumScore = Math.min(
    100,
    Math.round(completionRate * 0.5 + Math.min(totalStudyMinutes, 420) / 4.2 + activeDays * 3)
  );

  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  const firstName =
    (typeof claims.firstName === "string" && claims.firstName) ||
    (typeof claims.given_name === "string" && claims.given_name) ||
    "there";

  const recommendations = [
    completionRate < 60
      ? {
          id: "assignment-catchup",
          title: "Raise assignment completion this week",
          description: `You are at ${completionRate}% completion. Close at least 2 open tasks to regain momentum.`,
          href: "/assignments",
          cta: "Open Assignments",
        }
      : null,
    totalStudyMinutes < 180
      ? {
          id: "study-volume",
          title: "Increase weekly deep-work volume",
          description: `Only ${totalStudyMinutes} minutes logged in the last 7 days. Target 240+ minutes.`,
          href: "/pomodoro",
          cta: "Start Focus Session",
        }
      : null,
    upcomingExamCount > 0
      ? {
          id: "exam-briefing",
          title: "Prepare your next exam sprint",
          description: `${upcomingExamCount} upcoming exam${upcomingExamCount > 1 ? "s" : ""} detected. Build a revision block now.`,
          href: "/exams",
          cta: "Review Exam Plan",
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string;
    title: string;
    description: string;
    href: string;
    cta: string;
  }>;

  const topRecommendations =
    recommendations.length > 0
      ? recommendations.slice(0, 3)
      : [
          {
            id: "steady",
            title: "Your academic rhythm is stable",
            description: "Keep maintaining this consistency and continue compounding progress.",
            href: "/dashboard",
            cta: "Open Dashboard",
          },
        ];

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/dashboard" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-primary/30 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(36rem_20rem_at_8%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(32rem_18rem_at_100%_0%,oklch(0.62_0.1_166/.18),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium Insights Hub
                </Badge>
                <Badge variant="outline">{format(now, "EEE, MMM d")}</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Academic Insights, {firstName}</h1>
              <p className="text-sm text-muted-foreground">
                Track execution quality, study consistency, and workload pressure from one analytics cockpit.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{totalStudyMinutes} minutes this week</Badge>
                <Badge variant="secondary">{upcomingExamCount} upcoming exams</Badge>
                <Badge variant="secondary">{openAssignmentsCount} open assignments</Badge>
                <Badge variant="secondary">Momentum {momentumScore}%</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/pomodoro">
                  <TimerReset className="mr-2 h-4 w-4" />
                  Start Focus
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Analyze With AI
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
                <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-2xl font-bold">{completionRate}%</p>
                <Progress value={completionRate} className="h-2" />
                <p className="text-xs text-muted-foreground">
                  {completedAssignments} of {totalAssignments} assignments completed
                </p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Study Minutes</CardTitle>
                <Clock3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{totalStudyMinutes}</p>
                <p className="text-xs text-muted-foreground">avg {averageDailyMinutes} min/day over 7 days</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Days</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{activeDays}/7</p>
                <p className="text-xs text-muted-foreground">
                  Best day: {bestDayPoint?.name ?? "N/A"} ({bestDayPoint?.total ?? 0} min)
                </p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Subject Coverage</CardTitle>
                <BookOpenCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-2xl font-bold">{subjectCoverageScore}%</p>
                <Progress value={subjectCoverageScore} className="h-2" />
                <p className="text-xs text-muted-foreground">{linkedSubjects} active subject tracks</p>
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
                  <CalendarClock className="h-4 w-4 text-primary" />
                  Study Velocity (7 Days)
                </CardTitle>
                <Badge variant="outline">Daily Minutes</Badge>
              </CardHeader>
              <CardContent>
                <OverviewChart data={chartData} />
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Focus Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {subjectChartData.length > 0 ? (
                  <>
                    <SubjectPieChart data={subjectChartData} />
                    {topSubject ? (
                      <div className="rounded-lg border border-primary/30 bg-primary/10 p-3">
                        <p className="text-xs text-muted-foreground">Top focus subject</p>
                        <p className="text-sm font-semibold">{topSubject.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {topSubject.value} {logs.length > 0 ? "study minutes" : "linked assignments"}
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No subject distribution yet. Add study logs or assignments to populate this view.
                  </p>
                )}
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
                <Badge variant="outline">Execution Plan</Badge>
              </CardHeader>
              <CardContent className="space-y-2 sm:space-y-3">
                {topRecommendations.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/60 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">{item.title}</p>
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
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/assignments">Review Assignments</Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/exams">Open Exam Planner</Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/study-planner">Adjust Study Plan</Link>
                </Button>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>
    </MotionPage>
  );
}
