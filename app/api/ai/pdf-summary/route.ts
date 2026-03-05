import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { requestHuggingFaceChatCompletion } from "@/lib/ai";

const MAX_TEXT_CHARS = 120_000;
const MAX_CHUNK_CHARS = 7_000;
const MAX_CHUNKS = 12;

const normalizeText = (value: string) =>
  value
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const chunkText = (text: string) => {
  const chunks: string[] = [];
  let current = "";

  const pushCurrent = () => {
    const trimmed = current.trim();
    if (trimmed) chunks.push(trimmed);
    current = "";
  };

  const appendSegment = (segment: string) => {
    if (!segment) return;
    if (segment.length > MAX_CHUNK_CHARS) {
      const words = segment.split(/\s+/);
      let local = "";
      for (const word of words) {
        if ((local + " " + word).trim().length > MAX_CHUNK_CHARS) {
          if (local.trim()) chunks.push(local.trim());
          local = word;
        } else {
          local = `${local} ${word}`.trim();
        }
      }
      if (local.trim()) chunks.push(local.trim());
      return;
    }

    if ((current + "\n\n" + segment).trim().length > MAX_CHUNK_CHARS) {
      pushCurrent();
    }
    current = `${current}\n\n${segment}`.trim();
  };

  const paragraphs = text.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);
  for (const paragraph of paragraphs) {
    appendSegment(paragraph);
    if (chunks.length >= MAX_CHUNKS) break;
  }
  if (chunks.length < MAX_CHUNKS) pushCurrent();

  return chunks.slice(0, MAX_CHUNKS);
};

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return new NextResponse("Unauthorized", { status: 401 });

    const body = await req.json();
    const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "PDF document";
    const rawText = typeof body?.text === "string" ? body.text : "";
    if (!rawText.trim()) return new NextResponse("PDF text content is required.", { status: 400 });

    const normalizedText = normalizeText(rawText);
    if (normalizedText.length < 120) {
      return new NextResponse("Could not extract enough text from this PDF.", { status: 400 });
    }

    const wasTruncated = normalizedText.length > MAX_TEXT_CHARS;
    const limitedText = normalizedText.slice(0, MAX_TEXT_CHARS);
    const chunks = chunkText(limitedText);
    if (chunks.length === 0) {
      return new NextResponse("Unable to split PDF content for summarization.", { status: 400 });
    }

    const partialSummaries: string[] = [];
    for (let i = 0; i < chunks.length; i += 1) {
      const chunk = chunks[i];
      const result = await requestHuggingFaceChatCompletion({
        messages: [
          {
            role: "system",
            content:
              "You summarize study material. Be clear, concise, factual, and use markdown bullet points.",
          },
          {
            role: "user",
            content: [
              `Summarize this excerpt from "${fileName}" (part ${i + 1} of ${chunks.length}).`,
              "Focus on key ideas, important facts, and practical study takeaways.",
              "Use markdown with short bullets only.",
              "",
              chunk,
            ].join("\n"),
          },
        ],
        maxTokens: 320,
        temperature: 0.4,
      });

      if (!result.ok) {
        const details =
          result.triedModels.length > 1
            ? `${result.error}\nTried: ${result.triedModels.join(", ")}`
            : result.error;
        return new NextResponse(`Chunk summarization failed: ${details}`, { status: 500 });
      }

      partialSummaries.push(`### Part ${i + 1}\n${result.content}`);
    }

    const mergedSummaryResult = await requestHuggingFaceChatCompletion({
      messages: [
        {
          role: "system",
          content:
            "You are an expert study coach. Merge notes into one final markdown summary with clear sections and concise points.",
        },
        {
          role: "user",
          content: [
            `Create a final concise study summary for "${fileName}" from the section summaries below.`,
            "Output format:",
            "## TL;DR",
            "## Key Concepts",
            "## Important Details",
            "## Study Plan",
            "## Quick Self-Test (5 questions)",
            "",
            partialSummaries.join("\n\n"),
          ].join("\n"),
        },
      ],
      maxTokens: 700,
      temperature: 0.35,
    });

    if (!mergedSummaryResult.ok) {
      const fallback = `## Summary (${fileName})\n\n${partialSummaries.join("\n\n")}`;
      return NextResponse.json({
        role: "assistant",
        content: fallback,
        meta: {
          chunksUsed: chunks.length,
          truncated: wasTruncated,
          fallbackUsed: true,
        },
      });
    }

    return NextResponse.json({
      role: "assistant",
      content: mergedSummaryResult.content,
      meta: {
        chunksUsed: chunks.length,
        truncated: wasTruncated,
      },
    });
  } catch (error) {
    console.log("[AI_PDF_SUMMARY_ERROR]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
