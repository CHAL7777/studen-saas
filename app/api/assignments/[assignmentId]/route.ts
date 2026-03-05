import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

const parseDueDate = (value: unknown) => {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ assignmentId: string }> }
) {
  try {
    const { userId } = await auth();
    const body = await req.json();
    const { assignmentId } = await context.params;

    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const title = typeof body?.title === "string" ? body.title.trim() : undefined;
    const completed = body?.completed;
    const subjectId = typeof body?.subjectId === "string" ? body.subjectId.trim() : undefined;
    const parsedDueDate = body?.dueDate !== undefined ? parseDueDate(body.dueDate) : undefined;

    if (body?.dueDate !== undefined && !parsedDueDate) {
      return new NextResponse("Valid due date is required", { status: 400 });
    }
    const dueDate: Date | undefined = parsedDueDate ?? undefined;

    if (subjectId) {
      const subject = await db.subject.findFirst({
        where: { id: subjectId, userId },
        select: { id: true },
      });
      if (!subject) return new NextResponse("Subject not found", { status: 404 });
    }

    const result = await db.assignment.updateMany({
      where: { id: assignmentId, userId },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(completed !== undefined ? { completed: Boolean(completed) } : {}),
        ...(subjectId !== undefined ? { subjectId } : {}),
        ...(dueDate !== undefined ? { dueDate } : {}),
      },
    });

    if (result.count === 0) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const assignment = await db.assignment.findFirst({
      where: { id: assignmentId, userId }
    });

    if (!assignment) {
      return new NextResponse("Not Found", { status: 404 });
    }

    return NextResponse.json(assignment);
  } catch {
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ assignmentId: string }> }
) {
  try {
    const { userId } = await auth();
    const { assignmentId } = await context.params;

    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const result = await db.assignment.deleteMany({
      where: { id: assignmentId, userId }
    });

    if (result.count === 0) {
      return new NextResponse("Not Found", { status: 404 });
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse("Internal Error", { status: 500 });
  }
}
