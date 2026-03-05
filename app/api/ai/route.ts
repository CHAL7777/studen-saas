import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { requestHuggingFaceChatCompletion, type ChatMessage } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const rawMessages = body?.messages;

    if (!Array.isArray(rawMessages)) {
      return new NextResponse("Invalid request payload: messages must be an array.", { status: 400 });
    }

    const messages: ChatMessage[] = rawMessages
      .filter((message): message is ChatMessage => {
        return (
          message &&
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string" &&
          message.content.trim().length > 0
        );
      })
      .slice(-20);

    const result = await requestHuggingFaceChatCompletion({
      messages: [
        {
          role: "system",
          content:
            "You are a helpful student study assistant. Be concise, encouraging, and academic. Format responses in Markdown.",
        },
        ...messages,
      ],
      maxTokens: 400,
      temperature: 0.7,
    });

    if (!result.ok) {
      const details =
        result.triedModels.length > 1 ? `${result.error}\nTried: ${result.triedModels.join(", ")}` : result.error;
      return new NextResponse(details, { status: 500 });
    }

    return NextResponse.json({ role: "assistant", content: result.content });
  } catch (error) {
    console.log("[AI_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
