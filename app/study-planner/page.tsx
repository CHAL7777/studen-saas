"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { BackButton } from "@/components/navigation/back-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  MotionHoverLift,
  MotionPage,
  MotionStagger,
  MotionStaggerItem,
} from "@/components/ui/motion-primitives";
import { CalendarClock, CheckCircle2, LayoutGrid, Plus, Sparkles, TimerReset } from "lucide-react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIMES = ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"];
const SESSION_BLOCKS = [
  { day: "Mon", time: "10:00", label: "Calculus Deep Work", tone: "primary", durationHours: 2 },
  { day: "Tue", time: "14:00", label: "Chemistry Problem Set", tone: "accent", durationHours: 2 },
  { day: "Wed", time: "18:00", label: "History Reading", tone: "muted", durationHours: 1.5 },
  { day: "Thu", time: "10:00", label: "Physics Revision", tone: "primary", durationHours: 2 },
  { day: "Fri", time: "16:00", label: "Essay Drafting", tone: "accent", durationHours: 1.5 },
  { day: "Sat", time: "12:00", label: "Flashcard Review", tone: "muted", durationHours: 1 },
];
const WEEKLY_PLAYBOOK = [
  "Schedule hard subjects before 14:00 when focus is higher.",
  "Batch revision sessions into 90-120 minute blocks.",
  "Leave at least one low-pressure recovery block this week.",
];

export default function StudyPlannerPage() {
  const totalSessions = SESSION_BLOCKS.length;
  const weeklyHours = SESSION_BLOCKS.reduce((total, session) => total + session.durationHours, 0);
  const focusDensity = Math.round((totalSessions / (DAYS.length * TIMES.length)) * 100);
  const busiestDay = DAYS.map((day) => ({
    day,
    count: SESSION_BLOCKS.filter((session) => session.day === day).length,
  })).sort((a, b) => b.count - a.count)[0];

  const toneClassName = (tone: string) => {
    if (tone === "primary") return "bg-primary text-primary-foreground hover:bg-primary/90";
    if (tone === "accent") return "bg-accent text-accent-foreground hover:bg-accent/90";
    return "bg-secondary text-secondary-foreground hover:bg-secondary/90";
  };

  return (
    <MotionPage className="space-y-5">
      <BackButton fallbackHref="/dashboard" />

      <MotionHoverLift>
        <Card className="relative overflow-hidden border-primary/30 bg-card/80 py-0">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(36rem_20rem_at_6%_0%,oklch(0.72_0.15_48/.2),transparent_65%),radial-gradient(28rem_18rem_at_100%_0%,oklch(0.62_0.1_166/.16),transparent_62%)]" />
          <CardContent className="relative flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="gap-1 bg-primary/15 text-primary">
                  <Sparkles className="h-3 w-3" />
                  Premium Planner
                </Badge>
                <Badge variant="outline">{totalSessions} sessions</Badge>
                <Badge variant="outline">{weeklyHours.toFixed(1)} hours planned</Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Weekly Study Plan</h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Build a deliberate weekly execution map with high-focus windows, recovery balance, and clear outcomes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/pomodoro">
                  <TimerReset className="mr-2 h-4 w-4" />
                  Open Pomodoro
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ai">
                  <Sparkles className="mr-2 h-4 w-4" />
                  Optimize With AI
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </MotionHoverLift>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <MotionHoverLift>
          <Card className="overflow-hidden py-0">
            <CardHeader className="border-b border-border/70 bg-card/70 px-4 py-4 sm:px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <LayoutGrid className="h-4 w-4 text-primary" />
                Planning Grid
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Drag-and-drop can be added next; this version gives a strategic fixed blueprint.
              </p>
            </CardHeader>
            <CardContent className="p-4 sm:p-5">
              <div className="overflow-x-auto rounded-xl border border-border/70">
                <div className="min-w-[820px]">
                  <div className="grid grid-cols-8 border-b border-border/70 bg-card/75">
                    <div className="border-r border-border/70 p-3 text-center text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      Time
                    </div>
                    {DAYS.map((day) => (
                      <div
                        key={day}
                        className="border-r border-border/70 p-3 text-center text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground last:border-r-0"
                      >
                        {day}
                      </div>
                    ))}
                  </div>

                  {TIMES.map((time) => (
                    <div key={time} className="grid grid-cols-8 border-b border-border/70 last:border-b-0">
                      <div className="border-r border-border/70 bg-background/55 p-3 text-center text-xs font-semibold text-muted-foreground">
                        {time}
                      </div>
                      {DAYS.map((day) => {
                        const session = SESSION_BLOCKS.find((item) => item.day === day && item.time === time);
                        return (
                          <div
                            key={`${day}-${time}`}
                            className="min-h-[88px] border-r border-border/70 p-2 transition-colors hover:bg-muted/35 last:border-r-0"
                          >
                            {session ? (
                              <Badge className={`h-auto w-full justify-start whitespace-normal px-2 py-1 text-xs ${toneClassName(session.tone)}`}>
                                {session.label}
                              </Badge>
                            ) : (
                              <div className="flex h-full items-center justify-center rounded-md border border-dashed border-border/60 text-[11px] text-muted-foreground">
                                <Plus className="mr-1 h-3 w-3" />
                                Open Slot
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </MotionHoverLift>

        <div className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
          <Card className="py-0">
            <CardHeader className="border-b border-border/70 bg-card/70 px-4 py-4 sm:px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="h-4 w-4 text-primary" />
                Weekly Signals
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 py-4 sm:px-5">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-border/70 bg-background/55 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Density</p>
                  <p className="text-sm font-semibold">{focusDensity}%</p>
                </div>
                <div className="rounded-lg border border-border/70 bg-background/55 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Busiest Day</p>
                  <p className="text-sm font-semibold">{busiestDay.day}</p>
                </div>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/55 p-3">
                <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Playbook</p>
                <MotionStagger className="mt-2 space-y-2">
                  {WEEKLY_PLAYBOOK.map((item) => (
                    <MotionStaggerItem key={item}>
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <p className="text-xs text-foreground/90">{item}</p>
                      </div>
                    </MotionStaggerItem>
                  ))}
                </MotionStagger>
              </div>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardHeader className="border-b border-border/70 bg-card/70 px-4 py-4 sm:px-5">
              <CardTitle className="text-base">Quick Links</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 px-4 py-4 sm:px-5">
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/assignments">Review Assignments</Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/notes">Open Notes Vault</Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/exams">Plan Exam Prep</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </MotionPage>
  );
}
