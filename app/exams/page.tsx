import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { CalendarView } from "@/components/exams/calendar-view";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { endOfWeek, format, isBefore, startOfDay, startOfWeek } from "date-fns";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Brain,
  BookOpenCheck,
  CalendarCheck2,
  CalendarClock,
  Clock3,
  Lightbulb,
  Plus,
  Sparkles,
  TimerReset,
  TriangleAlert,
  TrendingUp,
} from "lucide-react";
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

export default async function ExamsPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/");

  const now = new Date();
  const today = startOfDay(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [exams, assignments, studyMinutesAggregate] = await Promise.all([
    db.exam.findMany({
      where: { userId },
      include: { subject: true },
      orderBy: [{ date: "asc" }, { updatedAt: "desc" }],
    }),
    db.assignment.findMany({
      where: { userId, completed: false },
      include: { subject: true },
      orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
    }),
    db.studyLog.aggregate({
      where: { userId, createdAt: { gte: weekStart, lte: weekEnd } },
      _sum: { duration: true },
    }),
  ]);

  const events = [
    ...exams.map((e) => ({
      id: e.id,
      title: `Exam: ${e.title}`,
      date: e.date,
      type: "exam" as const,
      subjectColor: e.subject.color,
    })),
    ...assignments.map((a) => ({
      id: a.id,
      title: `Due: ${a.title}`,
      date: a.dueDate,
      type: "assignment" as const,
      subjectColor: a.subject.color,
    })),
  ];

  const upcomingExams = exams.filter((exam) => !isBefore(startOfDay(new Date(exam.date)), today)).slice(0, 8);
  const upcomingDeadlines = assignments
    .filter((assignment) => !isBefore(startOfDay(new Date(assignment.dueDate)), today))
    .slice(0, 8);
  const examsThisWeek = upcomingExams.filter(
    (exam) => startOfDay(new Date(exam.date)) >= weekStart && startOfDay(new Date(exam.date)) <= weekEnd
  );
  const deadlinesThisWeek = upcomingDeadlines.filter(
    (assignment) =>
      startOfDay(new Date(assignment.dueDate)) >= weekStart &&
      startOfDay(new Date(assignment.dueDate)) <= weekEnd
  );
  const overdueDeadlines = assignments.filter(
    (assignment) => startOfDay(new Date(assignment.dueDate)) < today
  ).length;
  const nextExam = upcomingExams[0];
  const studyMinutesThisWeek = studyMinutesAggregate._sum.duration ?? 0;
  const schedulePressure = examsThisWeek.length * 3 + deadlinesThisWeek.length * 2 + overdueDeadlines * 3;
  const pressureLabel =
    schedulePressure >= 14 ? "High pressure" : schedulePressure >= 8 ? "Moderate pressure" : "Balanced";
  const deadlinesIn72Hours = assignments.filter((assignment) => {
    const diff = assignment.dueDate.getTime() - now.getTime();
    return diff >= 0 && diff <= 72 * 60 * 60 * 1000;
  }).length;
  const readinessScore =
    upcomingExams.length === 0
      ? Math.min(100, Math.round(50 + studyMinutesThisWeek / 6))
      : Math.min(
          100,
          Math.round((studyMinutesThisWeek / Math.max(1, upcomingExams.length * 150)) * 100) -
            overdueDeadlines * 6
        );

  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  const firstName =
    (typeof claims.firstName === "string" && claims.firstName) ||
    (typeof claims.given_name === "string" && claims.given_name) ||
    "there";

  const recommendations: Recommendation[] = [];

  if (upcomingExams.length === 0) {
    recommendations.push({
      id: "first-exam",
      title: "Schedule your first upcoming exam",
      description: "Add exam milestones now so your prep windows are visible early.",
      href: "/exams/new",
      cta: "Add Exam",
      tone: "growth",
    });
  }

  if (examsThisWeek.length >= 2 && studyMinutesThisWeek < 180) {
    recommendations.push({
      id: "prep-load",
      title: "Increase prep time for this week",
      description: `${examsThisWeek.length} exams this week with only ${studyMinutesThisWeek} study minutes logged.`,
      href: "/pomodoro",
      cta: "Start Focus Session",
      tone: "focus",
    });
  }

  if (overdueDeadlines > 0) {
    recommendations.push({
      id: "overdue-deadline",
      title: "Resolve overdue assignment deadlines",
      description: `${overdueDeadlines} deadline${overdueDeadlines > 1 ? "s are" : " is"} overdue and can hurt exam prep.`,
      href: "/assignments",
      cta: "Clear Deadlines",
      tone: "critical",
    });
  }

  if (deadlinesThisWeek.length >= 4) {
    recommendations.push({
      id: "trim-week",
      title: "Trim your weekly deadline load",
      description: `${deadlinesThisWeek.length} assignment deadlines are due this week.`,
      href: "/study-planner",
      cta: "Replan Week",
      tone: "focus",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "stable",
      title: "Your exam track is stable",
      description: "Keep preparing early and maintain this consistency.",
      href: "/notes/new",
      cta: "Create Revision Note",
      tone: "growth",
    });
  }

  const topRecommendations = recommendations.slice(0, 3);

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/dashboard" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-border/70 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(36rem_18rem_at_5%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(32rem_16rem_at_100%_0%,oklch(0.62_0.1_166/.18),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium Exam Ops
                </Badge>
                <Badge variant="outline">{format(now, "EEE, MMM d")}</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Exam Control Center, {firstName}</h1>
              <p className="text-sm text-muted-foreground">
                Balance exam milestones and assignment deadlines from one timeline.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{upcomingExams.length} upcoming exams</Badge>
                <Badge variant="secondary">{deadlinesThisWeek.length} deadlines this week</Badge>
                <Badge variant="secondary">{studyMinutesThisWeek} min study time</Badge>
                <Badge variant="secondary">Readiness {Math.max(0, readinessScore)}%</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/exams/new">
                  <Plus className="mr-2 h-4 w-4" />
                  New Exam
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/assignments/new">
                  <BookOpenCheck className="mr-2 h-4 w-4" />
                  New Assignment
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/pomodoro">
                  <TimerReset className="mr-2 h-4 w-4" />
                  Start Focus
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Brain className="mr-2 h-4 w-4" />
                  Strategy With AI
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
                <CardTitle className="text-sm font-medium">Upcoming Exams</CardTitle>
                <AlertCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{upcomingExams.length}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Open Deadlines</CardTitle>
                <BookOpenCheck className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{upcomingDeadlines.length}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">This Week</CardTitle>
                <CalendarCheck2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{examsThisWeek.length}</p>
                <p className="text-xs text-muted-foreground">exams scheduled</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overdue</CardTitle>
                <TriangleAlert className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{overdueDeadlines}</p>
                <p className="text-xs text-muted-foreground">assignment deadlines</p>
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
                <p className="text-2xl font-bold">{studyMinutesThisWeek}</p>
                <p className="text-xs text-muted-foreground">this week</p>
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
                <Badge variant="outline">Smart Prep</Badge>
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
                          <TriangleAlert className="h-4 w-4 text-destructive" />
                        ) : item.tone === "focus" ? (
                          <CalendarClock className="h-4 w-4 text-primary" />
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
                  <Sparkles className="h-4 w-4 text-primary" />
                  Schedule Pulse
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Readiness</p>
                    <p className="text-sm font-semibold">{Math.max(0, readinessScore)}%</p>
                  </div>
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Due in 72h</p>
                    <p className="text-sm font-semibold">{deadlinesIn72Hours}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Pressure</span>
                    <span>{pressureLabel}</span>
                  </div>
                  <Progress value={Math.min(schedulePressure * 8, 100)} className="h-2" />
                </div>
                {nextExam ? (
                  <div className="rounded-xl border border-primary/30 bg-primary/10 p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Next exam</p>
                    <p className="font-semibold">{nextExam.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {nextExam.subject.name} • {format(nextExam.date, "PPP")}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No upcoming exams yet.</p>
                )}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionStagger className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader>
                <CardTitle>Latest Upcoming Exams</CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingExams.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No upcoming exams scheduled.</p>
                ) : (
                  <MotionStagger className="space-y-3">
                    {upcomingExams.slice(0, 6).map((exam) => (
                      <MotionStaggerItem key={exam.id}>
                        <div className="flex items-center justify-between rounded-md border p-2.5 sm:p-3">
                          <div>
                            <p className="font-medium">{exam.title}</p>
                            <p className="text-xs text-muted-foreground">{exam.subject.name}</p>
                          </div>
                          <p className="text-sm font-medium">{format(exam.date, "PPP")}</p>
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
              <CardHeader>
                <CardTitle>Latest Assignment Deadlines</CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingDeadlines.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No open assignment deadlines.</p>
                ) : (
                  <MotionStagger className="space-y-3">
                    {upcomingDeadlines.slice(0, 6).map((assignment) => (
                      <MotionStaggerItem key={assignment.id}>
                        <div className="flex items-center justify-between rounded-md border p-2.5 sm:p-3">
                          <div>
                            <p className="font-medium">{assignment.title}</p>
                            <p className="text-xs text-muted-foreground">{assignment.subject.name}</p>
                          </div>
                          <p className="text-sm font-medium">{format(assignment.dueDate, "PPP")}</p>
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

      <MotionStagger>
        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>Planner Calendar</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[11px]">
                    Exams
                  </Badge>
                  <Badge variant="secondary" className="text-[11px]">
                    Assignments
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <CalendarView events={events} />
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>
    </MotionPage>
  );
}
