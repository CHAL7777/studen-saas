import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { noteId } = await context.params;
    const note = await db.note.findFirst({
      where: { id: noteId, userId },
    });

    if (!note) return new NextResponse("Not Found", { status: 404 });
    return NextResponse.json(note);
  } catch (error) {
    console.log("[NOTE_GET]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { noteId } = await context.params;
    const body = await req.json();
    const title = typeof body?.title === "string" ? body.title.trim() : undefined;
    const content = typeof body?.content === "string" ? body.content : undefined;

    const result = await db.note.updateMany({
      where: { id: noteId, userId },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(content !== undefined ? { content } : {}),
      },
    });
    if (result.count === 0) return new NextResponse("Not Found", { status: 404 });

    const note = await db.note.findFirst({
      where: { id: noteId, userId },
    });
    if (!note) return new NextResponse("Not Found", { status: 404 });

    return NextResponse.json(note);
  } catch (error) {
    console.log("[NOTE_PATCH]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const { noteId } = await context.params;
    const result = await db.note.deleteMany({
      where: { id: noteId, userId },
    });
    if (result.count === 0) return new NextResponse("Not Found", { status: 404 });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.log("[NOTE_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
