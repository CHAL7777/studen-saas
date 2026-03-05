import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { ensureDbUser } from "@/lib/user";

const parseExamDate = (value: unknown) => {
  if (typeof value !== "string" && !(value instanceof Date)) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
};

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const exams = await db.exam.findMany({
      where: { userId },
      include: { subject: true },
      orderBy: { date: "asc" },
    });

    return NextResponse.json(exams);
  } catch (error) {
    console.log("[EXAMS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const subjectId = typeof body?.subjectId === "string" ? body.subjectId.trim() : "";
    const date = parseExamDate(body?.date);

    if (!title) return new NextResponse("Title is required", { status: 400 });
    if (!subjectId) return new NextResponse("Subject is required", { status: 400 });
    if (!date) return new NextResponse("Valid exam date is required", { status: 400 });

    const subject = await db.subject.findFirst({
      where: { id: subjectId, userId },
      select: { id: true },
    });
    if (!subject) return new NextResponse("Subject not found", { status: 404 });

    await ensureDbUser(userId);

    const exam = await db.exam.create({
      data: {
        title,
        date,
        subjectId,
        userId,
      },
      include: { subject: true },
    });

    return NextResponse.json(exam, { status: 201 });
  } catch (error) {
    console.log("[EXAMS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
