"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, CheckCircle2, FileText, FileUp, Lightbulb, Loader2, Send, Sparkles, User } from "lucide-react";
import { BackButton } from "@/components/navigation/back-button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MotionPage } from "@/components/ui/motion-primitives";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";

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
const QUICK_PROMPTS = [
  "Create a 7-day revision plan for Calculus and Physics.",
  "Explain photosynthesis like I'm preparing for a final exam.",
  "Generate 10 quiz questions from my notes and include answers.",
  "Help me break this assignment into a 2-day action plan.",
];
const CAPABILITIES = [
  "Concise explanations with markdown structure",
  "Study plans with milestones and time blocks",
  "PDF summaries with key points and quick self-test",
];

const formatFileSize = (sizeInBytes: number) => {
  if (sizeInBytes < 1024 * 1024) return `${Math.max(1, Math.round(sizeInBytes / 1024))} KB`;
  return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
};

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
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isBusy = isLoading || isPdfLoading;
  const canSend = input.trim().length > 0 && !isBusy;
  const pdfStatus = useMemo(() => {
    if (!pdfFile) return "No PDF selected yet.";
    return `${pdfFile.name} • ${formatFileSize(pdfFile.size)}`;
  }, [pdfFile]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isBusy]);

  const sendMessage = async (rawMessage: string) => {
    if (isBusy) return;
    const content = rawMessage.trim();
    if (!content) return;

    const userMessage: Message = { role: "user", content };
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

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage(input);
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
    <MotionPage className="space-y-4 sm:space-y-5">
      <Card className="relative overflow-hidden border-primary/30 bg-card/75 py-0">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(38rem_24rem_at_8%_0%,oklch(0.75_0.16_48/.22),transparent_62%),radial-gradient(36rem_24rem_at_95%_8%,oklch(0.68_0.12_166/.2),transparent_60%)]" />
        <CardContent className="relative p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <BackButton fallbackHref="/dashboard" />
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium AI Workspace
                </Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">AI Tutor</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Ask focused questions, generate structured study plans, and summarize lecture PDFs in one polished
                workspace.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:w-auto">
              <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 text-center">
                <p className="text-xs text-muted-foreground">Messages</p>
                <p className="text-lg font-semibold">{messages.length}</p>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 text-center">
                <p className="text-xs text-muted-foreground">PDF</p>
                <p className="text-lg font-semibold">{pdfFile ? "Ready" : "None"}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="relative flex min-h-[68vh] flex-col overflow-hidden py-0">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(26rem_18rem_at_0%_100%,oklch(0.64_0.14_48/.08),transparent_65%),radial-gradient(24rem_16rem_at_100%_0%,oklch(0.62_0.09_166/.1),transparent_65%)]" />
          <CardHeader className="relative border-b border-border/70 bg-card/70 px-4 py-4 backdrop-blur-sm sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bot className="h-4 w-4 text-primary" />
                Live Tutor Chat
              </CardTitle>
              {isBusy ? (
                <Badge variant="secondary" className="gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Working
                </Badge>
              ) : (
                <Badge variant="outline">Ready</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Ask anything academic. Responses are formatted for fast reading and note-taking.
            </p>
          </CardHeader>

          <CardContent className="relative flex-1 p-0">
            <ScrollArea className="h-[52vh] px-4 py-4 sm:h-[58vh] sm:px-6">
              {messages.length === 0 && (
                <div className="mt-12 flex flex-col items-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
                    <Bot className="h-7 w-7 text-primary" />
                  </div>
                  <h2 className="text-lg font-semibold">Start your premium study session</h2>
                  <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                    Choose a quick start below or type your own prompt. The assistant can explain, summarize, and quiz
                    you.
                  </p>
                  <div className="mt-5 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                    {QUICK_PROMPTS.map((prompt) => (
                      <Button
                        key={prompt}
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          void sendMessage(prompt);
                        }}
                        className="h-auto justify-start whitespace-normal px-3 py-2 text-left text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        {prompt}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, index) => (
                <div
                  key={`${msg.role}-${index}-${msg.content.slice(0, 30)}`}
                  className={`mb-4 flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "assistant" && (
                    <Avatar className="h-8 w-8 shrink-0 border border-border/70">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        <Bot size={16} />
                      </AvatarFallback>
                    </Avatar>
                  )}

                  <div
                    className={`max-w-[86%] rounded-2xl border px-4 py-3 text-sm shadow-sm ${
                      msg.role === "user"
                        ? "border-primary/40 bg-primary text-primary-foreground"
                        : "border-border/70 bg-card/85 text-foreground"
                    }`}
                  >
                    <p
                      className={`mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                        msg.role === "user" ? "text-primary-foreground/80" : "text-muted-foreground"
                      }`}
                    >
                      {msg.role === "user" ? "You" : "AI Tutor"}
                    </p>
                    <div className="[&_p]:my-0 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5 [&_strong]:font-semibold [&_code]:rounded [&_code]:bg-black/10 [&_code]:px-1 [&_code]:py-0.5 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-black/10 [&_pre]:p-2 [&_a]:underline">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>

                  {msg.role === "user" && (
                    <Avatar className="h-8 w-8 shrink-0 border border-border/70">
                      <AvatarFallback className="bg-secondary text-secondary-foreground">
                        <User size={16} />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}

              {isBusy && (
                <div className="mb-4 flex gap-3">
                  <Avatar className="h-8 w-8 border border-border/70">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      <Bot size={16} />
                    </AvatarFallback>
                  </Avatar>
                  <div className="rounded-2xl border border-border/70 bg-card/80 px-4 py-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{isPdfLoading ? "Reading and summarizing PDF..." : "Thinking..."}</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </ScrollArea>
          </CardContent>

          <CardFooter className="relative border-t border-border/70 bg-background/65 px-4 py-4 backdrop-blur-xl sm:px-6">
            <div className="w-full space-y-3">
              <div className="rounded-xl border border-border/70 bg-card/75 p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <label
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-sm text-foreground ${
                      isBusy ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    <FileUp className="h-4 w-4 text-primary" />
                    <span className="max-w-[15rem] truncate">
                      {pdfFile ? `Selected: ${pdfFile.name}` : "Attach PDF for instant summary"}
                    </span>
                    <Input
                      key={pdfInputKey}
                      type="file"
                      accept=".pdf,application/pdf"
                      disabled={isBusy}
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        setPdfFile(file);
                      }}
                      className="hidden"
                    />
                  </label>
                  <Button type="button" variant="outline" disabled={!pdfFile || isBusy} onClick={onSummarizePdf}>
                    {isPdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Summarize PDF
                  </Button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {pdfFile
                    ? `Ready: ${pdfFile.name} (${formatFileSize(pdfFile.size)})`
                    : "Upload lecture slides or notes (PDF up to 15MB) and get a structured summary + self-test."}
                </p>
              </div>

              <form onSubmit={onSubmit} className="flex items-end gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask for a study plan, explanation, quiz, or revision strategy..."
                  disabled={isBusy}
                  rows={2}
                  className="min-h-[84px] flex-1 resize-none rounded-xl border-border/70 bg-card/80"
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendMessage(input);
                    }
                  }}
                />
                <Button type="submit" disabled={!canSend} className="h-11 px-4">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </CardFooter>
        </Card>

        <div className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
          <Card className="overflow-hidden py-0">
            <CardHeader className="border-b border-border/70 bg-card/70 px-4 py-4 sm:px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lightbulb className="h-4 w-4 text-primary" />
                Assistant Toolkit
              </CardTitle>
              <p className="text-xs text-muted-foreground">Quick starters for high-quality study outputs.</p>
            </CardHeader>
            <CardContent className="space-y-4 px-4 py-4 sm:px-5">
              <div className="space-y-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <Button
                    key={`side-${prompt}`}
                    type="button"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => {
                      void sendMessage(prompt);
                    }}
                    className="h-auto w-full justify-start whitespace-normal px-3 py-2 text-left text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    {prompt}
                  </Button>
                ))}
              </div>
              <div className="rounded-xl border border-border/70 bg-background/55 p-3">
                <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Capabilities</p>
                <ul className="mt-2 space-y-2 text-sm">
                  {CAPABILITIES.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardHeader className="border-b border-border/70 bg-card/70 px-4 py-4 sm:px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
                Session Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 py-4 sm:px-5">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-border/70 bg-background/55 px-3 py-2">
                  <p className="text-xs text-muted-foreground">State</p>
                  <p className="text-sm font-semibold">{isBusy ? "Running" : "Idle"}</p>
                </div>
                <div className="rounded-lg border border-border/70 bg-background/55 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Messages</p>
                  <p className="text-sm font-semibold">{messages.length}</p>
                </div>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/55 p-3">
                <p className="text-xs text-muted-foreground">Current PDF</p>
                <p className="mt-1 text-sm font-medium">{pdfStatus}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Limit: 15MB per file, up to 50 pages scanned for summary.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MotionPage>
  );
}
