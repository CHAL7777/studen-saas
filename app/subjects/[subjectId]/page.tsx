import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { 
  CheckCircle, 
  Clock, 
  Plus,
  CalendarPlus
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import { BackButton } from "@/components/navigation/back-button";

export default async function SubjectDetailPage({ 
  params 
}: { 
  params: Promise<{ subjectId: string }> 
}) {
  const { userId } = await auth();
  if (!userId) redirect("/");
  const { subjectId } = await params;

  // Fetch subject with all its relations
  const subject = await db.subject.findUnique({
    where: { id: subjectId },
    include: {
      assignments: { orderBy: [{ completed: "asc" }, { dueDate: "asc" }, { updatedAt: "desc" }] },
      exams: { orderBy: [{ date: "asc" }, { updatedAt: "desc" }] },
      studyLogs: { orderBy: { createdAt: "desc" }, take: 5 }
    }
  });

  if (!subject || subject.userId !== userId) redirect("/dashboard");

  const completedTasks = subject.assignments.filter(a => a.completed).length;
  const totalTasks = subject.assignments.length;
  const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  return (
    <div className="p-6 space-y-6">
      <BackButton fallbackHref="/subjects" />

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div 
            className="w-4 h-12 rounded-full" 
            style={{ backgroundColor: subject.color }} 
          />
          <div>
            <h1 className="text-3xl font-bold">{subject.name}</h1>
            <p className="text-muted-foreground">Subject Management Workspace</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/assignments/new?subjectId=${subject.id}`}>
            <Button size="sm" variant="outline"><Plus className="w-4 h-4 mr-2" /> Task</Button>
          </Link>
          <Link href={`/exams/new?subjectId=${subject.id}`}>
            <Button size="sm" variant="outline"><CalendarPlus className="w-4 h-4 mr-2" /> Exam</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Stats and Progress */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-sm font-medium">Course Progress</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-2">{Math.round(progress)}%</div>
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-2">
                {completedTasks} of {totalTasks} assignments completed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm font-medium text-primary">Upcoming Exams</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {subject.exams.length === 0 && <p className="text-xs text-muted-foreground">No upcoming exams.</p>}
              {subject.exams.map(exam => (
                <div key={exam.id} className="flex justify-between items-center border-b pb-2 last:border-0">
                  <span className="text-sm font-medium">{exam.title}</span>
                  <Badge variant="secondary">{format(new Date(exam.date), "MMM d")}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Assignments and Activity */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary" /> Pending Assignments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {subject.assignments.filter(a => !a.completed).map(assignment => (
                  <div key={assignment.id} className="flex items-center justify-between p-3 border rounded-lg transition hover:bg-accent/20">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary/45" />
                      <span className="text-sm font-medium">{assignment.title}</span>
                    </div>
                    <span className="text-xs font-mono text-destructive">
                      Due: {format(new Date(assignment.dueDate), "MMM d")}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" /> Recent Study Sessions
            </CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-4">
                {subject.studyLogs.map(log => (
                  <div key={log.id} className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">{format(new Date(log.createdAt), "PPp")}</span>
                    <span className="font-bold">{log.duration} minutes</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
