import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import {
  ArrowUpRight,
  Brain,
  CalendarClock,
  CalendarDays,
  Lightbulb,
  ListChecks,
  Plus,
  Shapes,
  Sparkles,
} from "lucide-react";
import { format } from "date-fns";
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
  tone: "focus" | "growth" | "warning";
};

export default async function SubjectsPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/");

  const subjects = await db.subject.findMany({
    where: { userId },
    include: { _count: { select: { assignments: true, exams: true } } },
    orderBy: { updatedAt: "desc" },
  });

  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);

  const totalAssignments = subjects.reduce((acc, subject) => acc + subject._count.assignments, 0);
  const totalExams = subjects.reduce((acc, subject) => acc + subject._count.exams, 0);
  const activeThisWeek = subjects.filter((subject) => subject.updatedAt >= weekAgo).length;
  const emptySubjects = subjects.filter((subject) => subject._count.assignments === 0).length;
  const averageLoad = subjects.length === 0 ? 0 : Math.round(totalAssignments / subjects.length);
  const linkedSubjects = subjects.filter((subject) => subject._count.assignments + subject._count.exams > 0).length;
  const subjectCoverage = subjects.length === 0 ? 0 : Math.round((linkedSubjects / subjects.length) * 100);
  const highLoadSubjects = subjects.filter(
    (subject) => subject._count.assignments + subject._count.exams >= 6
  ).length;

  const mostLoadedSubject = [...subjects].sort(
    (a, b) =>
      b._count.assignments + b._count.exams - (a._count.assignments + a._count.exams)
  )[0];
  const recentSubject = subjects[0];

  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  const firstName =
    (typeof claims.firstName === "string" && claims.firstName) ||
    (typeof claims.given_name === "string" && claims.given_name) ||
    "there";

  const recommendations: Recommendation[] = [];

  if (subjects.length === 0) {
    recommendations.push({
      id: "first-subject",
      title: "Create your first subject",
      description: "Start by creating one subject to organize assignments, exams, and notes.",
      href: "/subjects/new",
      cta: "Add Subject",
      tone: "growth",
    });
  }

  if (emptySubjects > 0) {
    recommendations.push({
      id: "attach-work",
      title: "Attach assignments to empty subjects",
      description: `${emptySubjects} subject${emptySubjects > 1 ? "s have" : " has"} no assignments yet.`,
      href: "/assignments/new",
      cta: "Add Assignment",
      tone: "focus",
    });
  }

  if (subjects.length > 0 && totalExams === 0) {
    recommendations.push({
      id: "schedule-exam",
      title: "Schedule your first exam milestone",
      description: "Adding exam dates now improves planning quality for each subject.",
      href: "/exams/new",
      cta: "Add Exam",
      tone: "growth",
    });
  }

  if (subjects.length > 0 && activeThisWeek === 0) {
    recommendations.push({
      id: "review-subject",
      title: "Review at least one subject today",
      description: "None of your subjects were updated this week. Refresh your plan for momentum.",
      href: "/subjects",
      cta: "Review Subjects",
      tone: "warning",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "maintain-structure",
      title: "Your subject structure is healthy",
      description: "Keep refining by adding notes and deadlines to maintain consistency.",
      href: "/notes/new",
      cta: "Capture Note",
      tone: "focus",
    });
  }

  const topRecommendations = recommendations.slice(0, 3);

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/dashboard" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-border/70 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(36rem_18rem_at_5%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(30rem_16rem_at_100%_0%,oklch(0.62_0.1_166/.16),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium Subject Ops
                </Badge>
                <Badge variant="outline">{format(now, "EEE, MMM d")}</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Subject Workspace, {firstName}</h1>
              <p className="text-sm text-muted-foreground">
                Organize every course with clear workload visibility and faster planning.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{subjects.length} subjects</Badge>
                <Badge variant="secondary">{totalAssignments} assignments linked</Badge>
                <Badge variant="secondary">{activeThisWeek} updated this week</Badge>
                <Badge variant="secondary">{subjectCoverage}% coverage</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/subjects/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Subject
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/assignments/new">
                  <ListChecks className="mr-2 h-4 w-4" />
                  Add Assignment
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/exams/new">
                  <CalendarDays className="mr-2 h-4 w-4" />
                  Add Exam
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Brain className="mr-2 h-4 w-4" />
                  Optimize With AI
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
                <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
                <Shapes className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{subjects.length}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Assignments Linked</CardTitle>
                <ListChecks className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{totalAssignments}</p>
                <p className="text-xs text-muted-foreground">avg {averageLoad} per subject</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Exams Linked</CardTitle>
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{totalExams}</p>
                <p className="text-xs text-muted-foreground">{emptySubjects} empty tracks</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Momentum</CardTitle>
                <Sparkles className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{activeThisWeek}</p>
                <p className="text-xs text-muted-foreground">subjects touched this week</p>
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
                  Adaptive Suggestions
                </CardTitle>
                <Badge variant="outline">Smart Guidance</Badge>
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
                  <CalendarClock className="h-4 w-4 text-primary" />
                  Subject Signals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 sm:space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Coverage</p>
                    <p className="text-sm font-semibold">{subjectCoverage}%</p>
                  </div>
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">High Load</p>
                    <p className="text-sm font-semibold">{highLoadSubjects}</p>
                  </div>
                </div>
                {mostLoadedSubject ? (
                  <div className="rounded-xl border border-primary/30 bg-primary/10 p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Most loaded</p>
                    <p className="font-semibold">{mostLoadedSubject.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {mostLoadedSubject._count.assignments} assignments • {mostLoadedSubject._count.exams} exams
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No subject data yet.</p>
                )}
                {recentSubject && (
                  <div className="rounded-xl border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Last updated</p>
                    <p className="font-semibold">{recentSubject.name}</p>
                    <p className="text-xs text-muted-foreground">Updated {format(recentSubject.updatedAt, "PPP")}</p>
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
              <Shapes className="h-4 w-4 text-primary" />
              Subject Library
            </CardTitle>
            <Badge variant="outline">{subjects.length} subjects</Badge>
          </CardHeader>
          <CardContent>
            {subjects.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">
                No subjects yet. Add one to start organizing assignments and exams.
              </p>
            ) : (
              <MotionStagger className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:gap-6 xl:grid-cols-3">
                {subjects.map((subject) => (
                  <MotionStaggerItem key={subject.id}>
                    <Link href={`/subjects/${subject.id}`} className="block h-full">
                      <MotionHoverLift className="h-full">
                        <Card
                          className="h-full cursor-pointer border-l-4 bg-gradient-to-br from-card via-card to-accent/15 transition"
                          style={{ borderLeftColor: subject.color }}
                        >
                          <CardHeader className="space-y-2">
                            <CardTitle className="text-lg">{subject.name}</CardTitle>
                            <Badge variant="outline" className="w-fit text-[11px]">
                              Updated {format(subject.updatedAt, "MMM d")}
                            </Badge>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <p className="text-muted-foreground">Assignments</p>
                              <Badge variant="secondary">{subject._count.assignments}</Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <p className="text-muted-foreground">Exams</p>
                              <Badge variant="secondary">{subject._count.exams}</Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <p className="text-muted-foreground">Load score</p>
                              <Badge variant="outline">{subject._count.assignments + subject._count.exams}</Badge>
                            </div>
                          </CardContent>
                        </Card>
                      </MotionHoverLift>
                    </Link>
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
