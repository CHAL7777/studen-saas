import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { ensureDbUser } from "@/lib/user";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const inviteCode = typeof body?.inviteCode === "string" ? body.inviteCode.trim() : "";

    if (!inviteCode) return new NextResponse("Invite code is required", { status: 400 });

    await ensureDbUser(userId);

    const group = await db.group.findUnique({
      where: { inviteCode },
      include: { _count: { select: { members: true } } },
    });
    if (!group) return new NextResponse("Group not found", { status: 404 });

    const existingMembership = await db.groupMember.findUnique({
      where: {
        groupId_userId: {
          groupId: group.id,
          userId,
        },
      },
    });

    if (!existingMembership) {
      await db.groupMember.create({
        data: {
          groupId: group.id,
          userId,
          role: group.userId === userId ? "OWNER" : "MEMBER",
        },
      });
    }

    const updatedGroup = await db.group.findUnique({
      where: { id: group.id },
      include: { _count: { select: { members: true } } },
    });

    return NextResponse.json({
      joined: !existingMembership,
      alreadyMember: Boolean(existingMembership),
      group: updatedGroup,
    });
  } catch (error) {
    console.log("[GROUPS_JOIN_POST]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
