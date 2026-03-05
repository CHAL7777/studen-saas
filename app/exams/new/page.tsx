import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExamForm } from "./exam-form";
import { BackButton } from "@/components/navigation/back-button";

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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackButton fallbackHref="/exams" />
      <h1 className="text-3xl font-bold tracking-tight">New Exam</h1>
      <Card>
        <CardHeader>
          <CardTitle>Create Exam</CardTitle>
        </CardHeader>
        <CardContent>
          <ExamForm subjects={subjects} initialSubjectId={subjectId} />
        </CardContent>
      </Card>
    </div>
  );
}
