import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { ensureDbUser } from "@/lib/user";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const groups = await db.group.findMany({
      where: { members: { some: { userId } } },
      include: {
        _count: { select: { members: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(groups);
  } catch (error) {
    console.log("[GROUPS_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const description = typeof body?.description === "string" ? body.description.trim() : "";

    if (!name) return new NextResponse("Group name is required", { status: 400 });
    if (name.length > 80) return new NextResponse("Group name is too long", { status: 400 });

    await ensureDbUser(userId);

    const group = await db.$transaction(async (tx) => {
      const created = await tx.group.create({
        data: {
          name,
          description: description || null,
          userId,
        },
      });

      await tx.groupMember.create({
        data: {
          groupId: created.id,
          userId,
          role: "OWNER",
        },
      });

      return tx.group.findUnique({
        where: { id: created.id },
        include: { _count: { select: { members: true } } },
      });
    });

    return NextResponse.json(group, { status: 201 });
  } catch (error) {
    console.log("[GROUPS_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
