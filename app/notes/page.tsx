import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, CalendarClock, FileText, Lightbulb, PenLine, Plus, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { format, startOfDay } from "date-fns";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";
import { BackButton } from "@/components/navigation/back-button";

type Recommendation = {
  id: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  tone: "focus" | "growth" | "warning";
};

export default async function NotesPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/");

  const notes = await db.note.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });

  const today = startOfDay(new Date());
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 7);
  const updatedToday = notes.filter((note) => note.updatedAt >= today).length;
  const updatedThisWeek = notes.filter((note) => note.updatedAt >= weekAgo).length;
  const staleNotes = notes.filter((note) => note.updatedAt < weekAgo).length;
  const longFormNotes = notes.filter((note) => (note.content || "").length > 800).length;
  const latestNote = notes[0];
  const totalCharacters = notes.reduce((total, note) => total + (note.content || "").length, 0);
  const averageNoteLength = notes.length === 0 ? 0 : Math.round(totalCharacters / notes.length);
  const knowledgeHealthScore = notes.length === 0 ? 0 : Math.min(100, Math.round((updatedThisWeek / notes.length) * 100));

  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  const firstName =
    (typeof claims.firstName === "string" && claims.firstName) ||
    (typeof claims.given_name === "string" && claims.given_name) ||
    "there";

  const recommendations: Recommendation[] = [];

  if (notes.length < 3) {
    recommendations.push({
      id: "build-base",
      title: "Build a stronger note base",
      description: "Create more subject notes so revision gets easier over time.",
      href: "/notes/new",
      cta: "Create Note",
      tone: "growth",
    });
  }

  if (notes.length > 0 && updatedToday === 0) {
    recommendations.push({
      id: "daily-recap",
      title: "Write a quick daily recap",
      description: "No notes updated today. Capture what you learned while it is fresh.",
      href: "/notes/new",
      cta: "Add Recap",
      tone: "focus",
    });
  }

  if (staleNotes >= 5) {
    recommendations.push({
      id: "refresh-stale",
      title: "Refresh older notes",
      description: `${staleNotes} notes have not been touched this week. Update key summaries.`,
      href: "/notes",
      cta: "Review Notes",
      tone: "warning",
    });
  }

  if (longFormNotes >= 2) {
    recommendations.push({
      id: "distill",
      title: "Distill long-form notes into key bullets",
      description: `${longFormNotes} long notes can be compressed into revision checklists.`,
      href: "/ai",
      cta: "Open AI Tutor",
      tone: "focus",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "momentum",
      title: "Your notes flow is healthy",
      description: "Keep capturing insights consistently to strengthen recall.",
      href: "/notes/new",
      cta: "Write New Note",
      tone: "growth",
    });
  }

  const topRecommendations = recommendations.slice(0, 3);

  return (
    <MotionPage className="space-y-6 sm:space-y-8">
      <BackButton fallbackHref="/dashboard" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-border/70 bg-card/80">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(35rem_18rem_at_6%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(30rem_16rem_at_100%_0%,oklch(0.62_0.1_166/.18),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:gap-5 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium Notes System
                </Badge>
                <Badge variant="outline">{format(new Date(), "EEE, MMM d")}</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Knowledge Vault, {firstName}</h1>
              <p className="text-sm text-muted-foreground">
                Capture, refine, and revisit notes to improve study retention.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary">{notes.length} notes</Badge>
                <Badge variant="secondary">{updatedToday} updated today</Badge>
                <Badge variant="secondary">{updatedThisWeek} updated this week</Badge>
                <Badge variant="secondary">{knowledgeHealthScore}% freshness</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/notes/new">
                  <Plus className="mr-2 h-4 w-4" />
                  New Note
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Summarize with AI
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Brain className="mr-2 h-4 w-4" />
                  Refine Structure
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </MotionHoverLift>

      <MotionStagger className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardContent className="p-4 sm:p-5">
                <p className="text-sm text-muted-foreground">Total Notes</p>
                <p className="text-2xl font-bold">{notes.length}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardContent className="p-4 sm:p-5">
                <p className="text-sm text-muted-foreground">Updated Today</p>
                <p className="text-2xl font-bold">{updatedToday}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardContent className="p-4 sm:p-5">
                <p className="text-sm text-muted-foreground">Updated This Week</p>
                <p className="text-2xl font-bold">{updatedThisWeek}</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardContent className="p-4 sm:p-5">
                <p className="text-sm text-muted-foreground">Avg Length</p>
                <p className="text-2xl font-bold">{averageNoteLength}</p>
                <p className="text-xs text-muted-foreground">characters per note</p>
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionStagger className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <MotionStaggerItem className="lg:col-span-2">
          <MotionHoverLift>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  Adaptive Recommendations
                </CardTitle>
                <Badge variant="outline">Writing Guidance</Badge>
              </CardHeader>
              <CardContent className="space-y-2 sm:space-y-3">
                {topRecommendations.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/60 p-2.5 sm:flex-row sm:items-center sm:justify-between sm:p-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {item.tone === "warning" ? (
                          <TrendingUp className="h-4 w-4 text-destructive" />
                        ) : item.tone === "focus" ? (
                          <PenLine className="h-4 w-4 text-primary" />
                        ) : (
                          <Sparkles className="h-4 w-4 text-accent-foreground" />
                        )}
                        <p className="text-sm font-semibold">{item.title}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={item.href}>{item.cta}</Link>
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>

        <MotionStaggerItem>
          <MotionHoverLift>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  Knowledge Signals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Freshness</p>
                    <p className="text-sm font-semibold">{knowledgeHealthScore}%</p>
                  </div>
                  <div className="rounded-lg border p-2.5 sm:p-3">
                    <p className="text-xs text-muted-foreground">Long-Form</p>
                    <p className="text-sm font-semibold">{longFormNotes}</p>
                  </div>
                </div>
                {latestNote ? (
                  <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/10 p-2.5 sm:p-3">
                    <p className="text-sm font-semibold">{latestNote.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Updated {format(latestNote.updatedAt, "PPP")} • {(latestNote.content || "").length} chars
                    </p>
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/notes/${latestNote.id}`}>Open Note</Link>
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No notes yet. Create your first note.</p>
                )}
              </CardContent>
            </Card>
          </MotionHoverLift>
        </MotionStaggerItem>
      </MotionStagger>

      <MotionHoverLift>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Note Library
            </CardTitle>
            <Badge variant="outline">{notes.length} total notes</Badge>
          </CardHeader>
          <CardContent>
            {notes.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">No notes yet. Create one to get started.</p>
            ) : (
              <MotionStagger className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {notes.map((note) => {
                  const notePreview = (note.content || "").replace(/\s+/g, " ").trim();
                  return (
                    <MotionStaggerItem key={note.id}>
                      <Link href={`/notes/${note.id}`} className="block h-full">
                        <MotionHoverLift className="h-full">
                          <Card className="h-40 border-border/70 bg-gradient-to-br from-card via-card to-accent/20 transition sm:h-44">
                            <CardContent className="flex h-full flex-col justify-between p-3 sm:p-4">
                              <div className="space-y-2.5 sm:space-y-3">
                                <div className="flex items-center justify-between">
                                  <FileText className="h-4 w-4 text-primary" />
                                  <Badge variant="outline" className="text-[11px]">
                                    {format(note.updatedAt, "MMM d")}
                                  </Badge>
                                </div>
                                <p className="truncate font-semibold">{note.title}</p>
                                <p className="text-xs text-muted-foreground">
                                  {notePreview.slice(0, 85) || "No preview yet."}
                                  {notePreview.length > 85 ? "..." : ""}
                                </p>
                              </div>
                              <p className="text-xs text-muted-foreground">Updated {format(note.updatedAt, "PPP")}</p>
                            </CardContent>
                          </Card>
                        </MotionHoverLift>
                      </Link>
                    </MotionStaggerItem>
                  );
                })}
              </MotionStagger>
            )}
          </CardContent>
        </Card>
      </MotionHoverLift>
    </MotionPage>
  );
}
