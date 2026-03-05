import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { endOfWeek, format, isBefore, startOfDay, startOfWeek } from "date-fns";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Brain,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  ListChecks,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { BackButton } from "@/components/navigation/back-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";

type Recommendation = {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
};

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/");
  const { subjectId } = await params;

  const [subject, studyStats] = await Promise.all([
    db.subject.findUnique({
      where: { id: subjectId },
      include: {
        assignments: { orderBy: [{ completed: "asc" }, { dueDate: "asc" }, { updatedAt: "desc" }] },
        exams: { orderBy: [{ date: "asc" }, { updatedAt: "desc" }] },
        studyLogs: { orderBy: { createdAt: "desc" }, take: 8 },
      },
    }),
    db.studyLog.aggregate({
      where: { subjectId, userId },
      _sum: { duration: true },
      _count: { id: true },
    }),
  ]);

  if (!subject || subject.userId !== userId) redirect("/dashboard");

  const now = new Date();
  const today = startOfDay(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const completedTasks = subject.assignments.filter((assignment) => assignment.completed).length;
  const totalTasks = subject.assignments.length;
  const pendingAssignments = subject.assignments.filter((assignment) => !assignment.completed);
  const overdueAssignments = pendingAssignments.filter((assignment) =>
    isBefore(startOfDay(new Date(assignment.dueDate)), today)
  );
  const dueThisWeek = pendingAssignments.filter((assignment) => {
    const dueDay = startOfDay(new Date(assignment.dueDate));
    return dueDay >= weekStart && dueDay <= weekEnd;
  });
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const upcomingExams = subject.exams.filter((exam) => !isBefore(startOfDay(new Date(exam.date)), today));
  const nextExam = upcomingExams[0];
  const examsThisWeek = upcomingExams.filter((exam) => {
    const examDay = startOfDay(new Date(exam.date));
    return examDay >= weekStart && examDay <= weekEnd;
  });

  const totalStudyMinutes = studyStats._sum.duration ?? 0;
  const totalStudySessions = studyStats._count.id ?? 0;
  const averageSessionLength = totalStudySessions === 0 ? 0 : Math.round(totalStudyMinutes / totalStudySessions);

  const pressureScore =
    overdueAssignments.length * 4 + dueThisWeek.length * 2 + examsThisWeek.length * 3 + (100 - progress) / 20;
  const pressureLabel = pressureScore >= 14 ? "High Pressure" : pressureScore >= 8 ? "Moderate" : "Balanced";

  const recommendations: Recommendation[] = [];
  if (overdueAssignments.length > 0) {
    recommendations.push({
      id: "clear-overdue",
      title: "Clear overdue assignments first",
      description: `${overdueAssignments.length} assignment${overdueAssignments.length > 1 ? "s are" : " is"} overdue in this subject.`,
      href: "/assignments",
      cta: "Resolve Overdue",
    });
  }

  if (upcomingExams.length > 0 && totalStudyMinutes < upcomingExams.length * 120) {
    recommendations.push({
      id: "raise-prep",
      title: "Increase revision volume before exams",
      description: `${upcomingExams.length} upcoming exam${upcomingExams.length > 1 ? "s" : ""} with ${totalStudyMinutes} total study minutes logged.`,
      href: "/pomodoro",
      cta: "Start Focus Session",
    });
  }

  if (pendingAssignments.length === 0 && upcomingExams.length > 0) {
    recommendations.push({
      id: "create-note",
      title: "Translate prep into concise revision notes",
      description: "Assignment queue is clear. Use this window to create high-value exam notes.",
      href: "/notes/new",
      cta: "Create Revision Note",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "steady",
      title: "Subject workflow is stable",
      description: "Maintain pace and keep your study sessions consistent through the week.",
      href: "/study-planner",
      cta: "Open Study Planner",
    });
  }

  const topRecommendations = recommendations.slice(0, 3);

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/subjects" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-primary/30 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(34rem_18rem_at_5%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(28rem_16rem_at_100%_0%,oklch(0.62_0.1_166/.18),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="h-11 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                      <Sparkles className="h-3 w-3" />
                      Premium Subject Workspace
                    </Badge>
                    <Badge variant="outline">{format(now, "EEE, MMM d")}</Badge>
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{subject.name}</h1>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Monitor assignments, exam pressure, and recent study execution from one focused subject dashboard.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{pendingAssignments.length} pending assignments</Badge>
                <Badge variant="secondary">{upcomingExams.length} upcoming exams</Badge>
                <Badge variant="secondary">{totalStudyMinutes} study minutes total</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href={`/assignments/new?subjectId=${subject.id}`}>
                  <Plus className="mr-2 h-4 w-4" />
                  New Task
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={`/exams/new?subjectId=${subject.id}`}>
                  <CalendarPlus className="mr-2 h-4 w-4" />
                  New Exam
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Brain className="mr-2 h-4 w-4" />
                  Ask AI Tutor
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
                <CardTitle className="text-sm font-medium">Course Completion</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-2xl font-bold">{progress}%</p>
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-muted-foreground">
                  {completedTasks} of {totalTasks} assignments completed
                </p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Queue</CardTitle>
                <ListChecks className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{pendingAssignments.length}</p>
                <p className="text-xs text-muted-foreground">{overdueAssignments.length} overdue items</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Upcoming Exams</CardTitle>
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{upcomingExams.length}</p>
                <p className="text-xs text-muted-foreground">{examsThisWeek.length} this week</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Study Output</CardTitle>
                <Clock3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{totalStudyMinutes}</p>
                <p className="text-xs text-muted-foreground">
                  {totalStudySessions} sessions • avg {averageSessionLength} min
                </p>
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
                  <Sparkles className="h-4 w-4 text-primary" />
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
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  Subject Signals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Pressure</p>
                    <p className="text-sm font-semibold">{pressureLabel}</p>
                  </div>
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Due This Week</p>
                    <p className="text-sm font-semibold">{dueThisWeek.length}</p>
                  </div>
                </div>
                {nextExam ? (
                  <div className="rounded-xl border border-primary/30 bg-primary/10 p-3">
                    <p className="text-xs text-muted-foreground">Next exam</p>
                    <p className="text-sm font-semibold">{nextExam.title}</p>
                    <p className="text-xs text-muted-foreground">{format(nextExam.date, "PPP")}</p>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No upcoming exams scheduled.</p>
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
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-primary" />
                  Assignment Queue
                </CardTitle>
                <Badge variant="outline">{pendingAssignments.length} open</Badge>
              </CardHeader>
              <CardContent>
                {pendingAssignments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No pending assignments in this subject.</p>
                ) : (
                  <MotionStagger className="space-y-3">
                    {pendingAssignments.map((assignment) => {
                      const isOverdue = isBefore(startOfDay(new Date(assignment.dueDate)), today);
                      return (
                        <MotionStaggerItem key={assignment.id}>
                          <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/60 p-3">
                            <div>
                              <p className="text-sm font-medium">{assignment.title}</p>
                              <div className="mt-1 flex items-center gap-2">
                                <Badge variant="outline" className="text-[11px]">
                                  {assignment.priority.toLowerCase()}
                                </Badge>
                                {isOverdue ? (
                                  <Badge variant="destructive" className="text-[11px]">
                                    overdue
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-[11px]">
                                    active
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <p className={`text-xs font-medium ${isOverdue ? "text-destructive" : "text-muted-foreground"}`}>
                              Due {format(new Date(assignment.dueDate), "MMM d")}
                            </p>
                          </div>
                        </MotionStaggerItem>
                      );
                    })}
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
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Recent Study Sessions
                </CardTitle>
                <Badge variant="outline">{totalStudySessions} total</Badge>
              </CardHeader>
              <CardContent>
                {subject.studyLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No study sessions logged yet for this subject.</p>
                ) : (
                  <MotionStagger className="space-y-3">
                    {subject.studyLogs.map((log) => (
                      <MotionStaggerItem key={log.id}>
                        <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/60 p-3">
                          <p className="text-xs text-muted-foreground">{format(log.createdAt, "PPp")}</p>
                          <p className="text-sm font-semibold">{log.duration} minutes</p>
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
