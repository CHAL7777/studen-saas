import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { ensureDbUser } from "@/lib/user";

const parseDuration = (value: unknown) => {
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed)) return null;
  const rounded = Math.round(parsed);
  if (rounded < 1 || rounded > 720) return null;
  return rounded;
};

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const logs = await db.studyLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
      },
    });

    return NextResponse.json(logs);
  } catch (error) {
    console.log("[STUDY_LOGS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const duration = parseDuration(body?.duration);
    const subjectId = typeof body?.subjectId === "string" ? body.subjectId.trim() : "";

    if (!duration) return new NextResponse("Valid duration is required", { status: 400 });
    if (!subjectId) return new NextResponse("Subject is required", { status: 400 });

    const subject = await db.subject.findFirst({
      where: { id: subjectId, userId },
      select: { id: true },
    });
    if (!subject) return new NextResponse("Subject not found", { status: 404 });

    await ensureDbUser(userId);

    const log = await db.studyLog.create({
      data: {
        duration,
        subjectId,
        userId,
      },
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
      },
    });

    return NextResponse.json(log, { status: 201 });
  } catch (error) {
    console.log("[STUDY_LOGS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
