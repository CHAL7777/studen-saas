import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

const parseExamDate = (value: unknown) => {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const { examId } = await context.params;

    const title = typeof body?.title === "string" ? body.title.trim() : undefined;
    const subjectId = typeof body?.subjectId === "string" ? body.subjectId.trim() : undefined;
    const parsedDate = body?.date !== undefined ? parseExamDate(body.date) : undefined;

    if (body?.date !== undefined && !parsedDate) {
      return new NextResponse("Valid exam date is required", { status: 400 });
    }
    const date: Date | undefined = parsedDate ?? undefined;

    if (subjectId) {
      const subject = await db.subject.findFirst({
        where: { id: subjectId, userId },
        select: { id: true },
      });
      if (!subject) return new NextResponse("Subject not found", { status: 404 });
    }

    const result = await db.exam.updateMany({
      where: { id: examId, userId },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(subjectId !== undefined ? { subjectId } : {}),
        ...(date !== undefined ? { date } : {}),
      },
    });

    if (result.count === 0) return new NextResponse("Not Found", { status: 404 });

    const exam = await db.exam.findFirst({
      where: { id: examId, userId },
      include: { subject: true },
    });
    if (!exam) return new NextResponse("Not Found", { status: 404 });

    return NextResponse.json(exam);
  } catch (error) {
    console.log("[EXAM_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ examId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { examId } = await context.params;
    const result = await db.exam.deleteMany({
      where: { id: examId, userId },
    });

    if (result.count === 0) return new NextResponse("Not Found", { status: 404 });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.log("[EXAM_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
