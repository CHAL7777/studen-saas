import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { AssignmentForm } from "@/app/forms/assignment-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackButton } from "@/components/navigation/back-button";

export default async function NewAssignmentPage({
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
    <div className="mx-auto max-w-2xl space-y-4 py-10">
      <BackButton fallbackHref="/assignments" />
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">New Assignment</CardTitle>
        </CardHeader>
        <CardContent>
          <AssignmentForm subjects={subjects} initialSubjectId={subjectId} />
        </CardContent>
      </Card>
    </div>
  );
}
