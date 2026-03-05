import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NoteEditor } from "./note-editor";
import { BackButton } from "@/components/navigation/back-button";

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ noteId: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect("/");

  const { noteId } = await params;

  const note = await db.note.findFirst({
    where: { id: noteId, userId },
  });

  if (!note) redirect("/notes");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <BackButton fallbackHref="/notes" />
      <h1 className="text-3xl font-bold tracking-tight">Edit Note</h1>
      <Card>
        <CardHeader>
          <CardTitle>{note.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <NoteEditor noteId={note.id} initialTitle={note.title} initialContent={note.content} />
        </CardContent>
      </Card>
    </div>
  );
}
