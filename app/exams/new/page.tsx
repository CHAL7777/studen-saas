import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { BackButton } from "@/components/navigation/back-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";
import { Brain, CalendarPlus, CheckCircle2, Plus, Sparkles } from "lucide-react";
import { ExamForm } from "./exam-form";

const EXAM_PLANNING_TIPS = [
  "Set exam dates as soon as announced to protect prep windows.",
  "Break preparation into 3 phases: review, practice, mock.",
  "Pair each exam with a matching weekly study block.",
];

export default async function NewExamPage({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const { subjectId } = await searchParams;
  const subjects = await db.subject.findMany({
    where: { userId },
    select: { id: true, name: true },
    orderBy: { updatedAt: "desc" },
  });

  const hasSubjects = subjects.length > 0;
  const preselectedSubjectName =
    subjectId && subjects.some((subject) => subject.id === subjectId)
      ? subjects.find((subject) => subject.id === subjectId)?.name
      : null;

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/exams" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-primary/30 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(34rem_18rem_at_8%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(30rem_16rem_at_100%_0%,oklch(0.62_0.1_166/.16),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium Exam Creation
                </Badge>
                <Badge variant="outline">{subjects.length} subject options</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Create New Exam</h1>
              <p className="text-sm text-muted-foreground">
                Add milestones early so exam prep and assignment deadlines stay aligned.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{hasSubjects ? "Ready to schedule" : "Needs subject first"}</Badge>
                {preselectedSubjectName ? <Badge variant="secondary">Preset: {preselectedSubjectName}</Badge> : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href="/subjects/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Subject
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

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <MotionHoverLift>
          <Card>
            <CardHeader className="border-b border-border/70">
              <CardTitle className="flex items-center gap-2">
                <CalendarPlus className="h-4 w-4 text-primary" />
                Exam Details
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              {hasSubjects ? (
                <ExamForm subjects={subjects} initialSubjectId={subjectId} />
              ) : (
                <div className="space-y-3 rounded-xl border border-border/70 bg-background/55 p-4">
                  <p className="text-sm text-muted-foreground">
                    You need at least one subject before creating an exam.
                  </p>
                  <Button asChild>
                    <Link href="/subjects/new">Create Subject</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </MotionHoverLift>

        <MotionStagger className="space-y-4">
          <MotionStaggerItem>
            <MotionHoverLift>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Planning Checklist</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {EXAM_PLANNING_TIPS.map((tip) => (
                    <div key={tip} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <p className="text-xs text-muted-foreground">{tip}</p>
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
                  <CardTitle className="text-base">Next Steps</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button asChild variant="outline" className="w-full justify-start">
                    <Link href="/exams">Open Exam Timeline</Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full justify-start">
                    <Link href="/study-planner">Adjust Study Planner</Link>
                  </Button>
                </CardContent>
              </Card>
            </MotionHoverLift>
          </MotionStaggerItem>
        </MotionStagger>
      </div>
    </MotionPage>
  );
}
