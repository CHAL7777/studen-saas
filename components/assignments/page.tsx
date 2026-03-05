import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { AssignmentItem } from "@/components/assignments/assignment-item";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus } from "lucide-react";

export default async function AssignmentsPage() {
  const { userId } = await auth();
  const assignments = await db.assignment.findMany({
    where: { userId: userId! },
    include: { subject: true },
    orderBy: [{ completed: 'asc' }, { dueDate: 'asc' }]
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Assignments</h1>
        <Link href="/assignments/new">
          <Button><Plus className="mr-2 h-4 w-4" /> New Assignment</Button>
        </Link>
      </div>

      <div className="grid gap-3">
        {assignments.length === 0 ? (
          <p className="text-center text-muted-foreground py-10">No assignments found. Add one to get started!</p>
        ) : (
          assignments.map((item) => (
            <AssignmentItem 
              key={item.id}
              id={item.id}
              title={item.title}
              completed={item.completed}
              subjectName={item.subject.name}
            />
          ))
        )}
      </div>
    </div>
  );
}