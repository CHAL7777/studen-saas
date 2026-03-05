import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ subjectId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { subjectId } = await context.params;
    const subject = await db.subject.findFirst({
      where: { id: subjectId, userId },
      include: {
        _count: {
          select: {
            assignments: true,
            exams: true,
            studyLogs: true,
            decks: true,
          },
        },
      },
    });

    if (!subject) return new NextResponse("Not Found", { status: 404 });
    return NextResponse.json(subject);
  } catch (error) {
    console.log("[SUBJECT_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ subjectId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { subjectId } = await context.params;
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : undefined;
    const color = typeof body?.color === "string" ? body.color.trim() : undefined;

    if (color !== undefined && !/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color)) {
      return new NextResponse("Invalid color", { status: 400 });
    }

    const result = await db.subject.updateMany({
      where: { id: subjectId, userId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(color !== undefined ? { color } : {}),
      },
    });
    if (result.count === 0) return new NextResponse("Not Found", { status: 404 });

    const subject = await db.subject.findFirst({
      where: { id: subjectId, userId },
    });
    if (!subject) return new NextResponse("Not Found", { status: 404 });

    return NextResponse.json(subject);
  } catch (error) {
    console.log("[SUBJECT_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ subjectId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { subjectId } = await context.params;
    const result = await db.subject.deleteMany({
      where: { id: subjectId, userId },
    });

    if (result.count === 0) return new NextResponse("Not Found", { status: 404 });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.log("[SUBJECT_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
