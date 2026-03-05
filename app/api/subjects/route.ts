import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { ensureDbUser } from "@/lib/user";

const randomHexColor = () => `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0")}`;

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const subjects = await db.subject.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      include: {
        _count: {
          select: {
            assignments: true,
            exams: true,
          },
        },
      },
    });

    return NextResponse.json(subjects);
  } catch (error) {
    console.log("[SUBJECTS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const color = typeof body?.color === "string" ? body.color.trim() : "";

    if (!userId) return new NextResponse("Unauthorized", { status: 401 });
    if (!name) return new NextResponse("Subject name is required", { status: 400 });

    await ensureDbUser(userId);

    const subject = await db.subject.create({
      data: {
        userId,
        name,
        color: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color) ? color : randomHexColor(),
      },
    });

    return NextResponse.json(subject);
  } catch (error) {
    console.log("[SUBJECTS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
