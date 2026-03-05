"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, FileUp, Loader2, Send, User } from "lucide-react";
import { BackButton } from "@/components/navigation/back-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  role: "user" | "assistant";
  content: string;
}

type PdfJsTextItem = { str?: string };
type PdfJsTextContent = { items: PdfJsTextItem[] };
type PdfJsPage = { getTextContent: () => Promise<PdfJsTextContent> };
type PdfJsDocument = { numPages: number; getPage: (pageNumber: number) => Promise<PdfJsPage> };
type PdfJsLib = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (params: { data: ArrayBuffer }) => { promise: Promise<PdfJsDocument> };
};

declare global {
  interface Window {
    pdfjsLib?: PdfJsLib;
    __pdfJsLoaderPromise?: Promise<PdfJsLib>;
  }
}

const PDF_JS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDF_JS_WORKER_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const MAX_PDF_PAGES = 50;
const MAX_PDF_SIZE_BYTES = 15 * 1024 * 1024;

const loadPdfJs = async (): Promise<PdfJsLib> => {
  if (typeof window === "undefined") throw new Error("PDF parsing only works in the browser.");

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_CDN;
    return window.pdfjsLib;
  }

  if (window.__pdfJsLoaderPromise) return window.__pdfJsLoaderPromise;

  window.__pdfJsLoaderPromise = new Promise<PdfJsLib>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${PDF_JS_CDN}"]`);
    if (existing) {
      existing.addEventListener("load", () => {
        if (!window.pdfjsLib) {
          reject(new Error("Failed to initialize pdf.js"));
          return;
        }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_CDN;
        resolve(window.pdfjsLib);
      });
      existing.addEventListener("error", () => reject(new Error("Failed to load pdf.js script.")));
      return;
    }

    const script = document.createElement("script");
    script.src = PDF_JS_CDN;
    script.async = true;
    script.onload = () => {
      if (!window.pdfjsLib) {
        reject(new Error("Failed to initialize pdf.js"));
        return;
      }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_CDN;
      resolve(window.pdfjsLib);
    };
    script.onerror = () => reject(new Error("Failed to load pdf.js script."));
    document.body.appendChild(script);
  });

  return window.__pdfJsLoaderPromise;
};

const extractPdfText = async (file: File) => {
  const pdfjs = await loadPdfJs();
  const data = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data }).promise;

  const pagesToRead = Math.min(pdf.numPages, MAX_PDF_PAGES);
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pagesToRead; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => (typeof item.str === "string" ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (pageText) pages.push(`Page ${pageNumber}: ${pageText}`);
  }

  return pages.join("\n\n");
};

export default function AIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfInputKey, setPdfInputKey] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  const isBusy = isLoading || isPdfLoading;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isBusy) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMessage];

    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Failed to fetch");
      }

      const data = (await response.json()) as { content?: string };
      setMessages((current) => [...current, { role: "assistant", content: data.content ?? "No response." }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setMessages((current) => [
        ...current,
        { role: "assistant", content: `I could not complete that request: ${message}` },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const onSummarizePdf = async () => {
    if (!pdfFile || isBusy) return;

    if (!pdfFile.name.toLowerCase().endsWith(".pdf")) {
      setMessages((current) => [
        ...current,
        { role: "assistant", content: "Please upload a valid `.pdf` file." },
      ]);
      return;
    }

    if (pdfFile.size > MAX_PDF_SIZE_BYTES) {
      setMessages((current) => [
        ...current,
        { role: "assistant", content: "This PDF is too large. Please upload a file smaller than 15MB." },
      ]);
      return;
    }

    setMessages((current) => [
      ...current,
      { role: "user", content: `Summarize this PDF: **${pdfFile.name}**` },
    ]);
    setIsPdfLoading(true);

    try {
      const extractedText = await extractPdfText(pdfFile);
      if (!extractedText.trim()) {
        throw new Error("Could not extract readable text from this PDF.");
      }

      const response = await fetch("/api/ai/pdf-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: pdfFile.name,
          text: extractedText,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "PDF summarization failed");
      }

      const data = (await response.json()) as { content?: string };
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.content ?? "I could not generate a summary from this PDF.",
        },
      ]);

      setPdfFile(null);
      setPdfInputKey((key) => key + 1);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Something went wrong.";
      setMessages((current) => [
        ...current,
        { role: "assistant", content: `I could not complete that request: ${message}` },
      ]);
    } finally {
      setIsPdfLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] flex-col gap-4">
      <div className="flex items-center gap-2">
        <BackButton fallbackHref="/dashboard" />
        <Bot className="h-8 w-8 text-primary" />
        <h2 className="text-3xl font-bold tracking-tight">AI Tutor</h2>
      </div>

      <Card className="flex flex-1 flex-col overflow-hidden">
        <CardHeader className="border-b border-border/70 bg-muted/40 p-4">
          <CardTitle className="text-sm font-normal text-muted-foreground">
            Ask questions, create study plans, or upload a PDF for an instant summary.
          </CardTitle>
        </CardHeader>

        <CardContent className="relative flex-1 p-0">
          <ScrollArea className="h-full space-y-4 p-4">
            {messages.length === 0 && (
              <div className="mt-20 flex h-full flex-col items-center justify-center text-muted-foreground">
                <Bot className="mb-4 h-12 w-12 opacity-20" />
                <p>No messages yet. Ask something or upload a PDF.</p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                className={`mb-4 flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      <Bot size={16} />
                    </AvatarFallback>
                  </Avatar>
                )}

                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 text-sm ${
                    msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                  }`}
                >
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>

                {msg.role === "user" && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-secondary text-secondary-foreground">
                      <User size={16} />
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}

            {isBusy && (
              <div className="flex gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    <Bot size={16} />
                  </AvatarFallback>
                </Avatar>
                <div className="rounded-lg bg-muted px-4 py-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{isPdfLoading ? "Reading and summarizing PDF..." : "Thinking..."}</span>
                  </div>
                </div>
              </div>
            )}
          </ScrollArea>
        </CardContent>

        <div className="border-t border-border/70 bg-card/70 p-4 backdrop-blur-sm">
          <div className="mb-3 rounded-lg border border-border/70 bg-background/40 p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                key={pdfInputKey}
                type="file"
                accept=".pdf,application/pdf"
                disabled={isBusy}
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setPdfFile(file);
                }}
                className="w-full"
              />
              <Button type="button" variant="outline" disabled={!pdfFile || isBusy} onClick={onSummarizePdf}>
                <FileUp className="h-4 w-4" />
                Summarize PDF
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Upload lecture slides or notes in PDF and get a structured summary + quick self-test.
            </p>
          </div>

          <form onSubmit={onSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ex: Create a 3-day study plan for calculus..."
              disabled={isBusy}
              className="flex-1"
            />
            <Button type="submit" disabled={isBusy || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
