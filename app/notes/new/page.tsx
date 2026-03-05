import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NewNoteForm } from "./new-note-form";
import { BackButton } from "@/components/navigation/back-button";

export default async function NewNotePage() {
  const { userId } = await auth();
  if (!userId) redirect("/");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackButton fallbackHref="/notes" />
      <h1 className="text-3xl font-bold tracking-tight">New Note</h1>
      <Card>
        <CardHeader>
          <CardTitle>Create Note</CardTitle>
        </CardHeader>
        <CardContent>
          <NewNoteForm />
        </CardContent>
      </Card>
    </div>
  );
}
