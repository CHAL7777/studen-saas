import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SubjectForm } from "@/components/assignments/forms/subject-form";
import { BackButton } from "@/components/navigation/back-button";

export default async function NewSubjectPage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  return (
    <div className="mx-auto mt-10 max-w-md space-y-4">
      <BackButton fallbackHref="/subjects" />
      <Card>
        <CardHeader>
          <CardTitle>Create Subject</CardTitle>
        </CardHeader>
        <CardContent>
          <SubjectForm />
        </CardContent>
      </Card>
    </div>
  );
}
