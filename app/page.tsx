import type { ReactNode } from "react";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Sparkles,
  Target,
  Timer,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function Home() {
  const { userId } = await auth();

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(56rem_34rem_at_0%_0%,oklch(0.72_0.15_48/.18),transparent_62%),radial-gradient(52rem_30rem_at_100%_0%,oklch(0.62_0.1_166/.16),transparent_60%),linear-gradient(to_bottom,transparent,oklch(0.2_0.015_35/.12))]" />

      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/90 p-1.5 shadow-md shadow-primary/35">
              <BrainCircuit className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide">StudentHub</p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Focus Workspace</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {userId ? (
              <Link
                href="/dashboard"
                className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-md shadow-primary/35 transition hover:-translate-y-0.5 hover:bg-primary/90"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/sign-in" className="text-sm font-medium text-muted-foreground transition hover:text-primary">
                  Sign In
                </Link>
                <Link
                  href="/sign-up"
                  className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-md shadow-primary/35 transition hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <section className="grid items-stretch gap-5 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/70 p-6 shadow-[0_20px_60px_-35px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:p-8">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(30rem_16rem_at_10%_0%,oklch(0.72_0.15_48/.12),transparent_64%)]" />
            <div className="relative space-y-6">
              <p className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                Academic Command Center
              </p>
              <h1 className="max-w-3xl text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                Plan. Focus. Finish. <span className="text-primary">Without chaos.</span>
              </h1>
              <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
                StudentHub combines your subjects, assignments, exams, notes, AI support, and deep-work timer in one
                fast workspace built for execution.
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  href={userId ? "/dashboard" : "/sign-up"}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 hover:bg-primary/90"
                >
                  {userId ? "Open Dashboard" : "Start Free"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={userId ? "/pomodoro" : "#features"}
                  className="inline-flex h-11 items-center rounded-full border border-border/70 bg-background/60 px-6 text-sm font-semibold text-foreground transition hover:bg-accent/45"
                >
                  {userId ? "Run Pomodoro" : "Explore Features"}
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <StatItem icon={<BookOpen className="h-4 w-4 text-amber-300" />} label="Subjects" value="Structured" />
                <StatItem icon={<Clock3 className="h-4 w-4 text-teal-300" />} label="Sessions" value="Timed Flow" />
                <StatItem icon={<CheckCircle2 className="h-4 w-4 text-rose-300" />} label="Tasks" value="On Track" />
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/75 p-6 shadow-[0_20px_60px_-35px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:p-8">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(28rem_16rem_at_100%_0%,oklch(0.62_0.1_166/.16),transparent_62%)]" />
            <div className="relative space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Today&apos;s Momentum</h2>
                <Sparkles className="h-4 w-4 text-primary" />
              </div>

              <div className="space-y-3">
                <PreviewRow icon={<Target className="h-4 w-4 text-primary" />} title="Priority Focus" detail="Calculus revision sprint" />
                <PreviewRow icon={<CalendarDays className="h-4 w-4 text-orange-300" />} title="Upcoming Deadline" detail="Essay draft due Friday" />
                <PreviewRow icon={<Timer className="h-4 w-4 text-cyan-300" />} title="Pomodoro Plan" detail="3 focus blocks queued" />
                <PreviewRow icon={<FileText className="h-4 w-4 text-emerald-300" />} title="Latest Note" detail="Biology summary updated" />
              </div>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="rounded-xl border border-border/70 bg-background/45 p-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Completion</p>
                  <p className="mt-1 text-2xl font-bold">78%</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/45 p-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Study Time</p>
                  <p className="mt-1 text-2xl font-bold">145m</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Core Stack</p>
            <h3 className="text-2xl font-black tracking-tight sm:text-3xl">Everything you need to execute your week.</h3>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <FeatureCard
              icon={<BookOpen className="h-5 w-5 text-amber-300" />}
              title="Subject Workspace"
              description="Organize assignments, exams, and notes by subject with clean workload visibility."
            />
            <FeatureCard
              icon={<CheckCircle2 className="h-5 w-5 text-rose-300" />}
              title="Assignment Board"
              description="Track priorities, due dates, and completion progress from one execution panel."
            />
            <FeatureCard
              icon={<BrainCircuit className="h-5 w-5 text-teal-300" />}
              title="AI Study Help"
              description="Generate concise explanations, recap notes, and practice prompts instantly."
            />
            <FeatureCard
              icon={<Timer className="h-5 w-5 text-cyan-300" />}
              title="Pomodoro Engine"
              description="Run focus cycles with smart breaks and auto-log sessions directly to study history."
            />
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <StepCard
            number="01"
            title="Capture"
            description="Add subjects and deadlines quickly so every commitment is visible."
          />
          <StepCard
            number="02"
            title="Execute"
            description="Use Pomodoro blocks and AI help to finish high-priority tasks without context switching."
          />
          <StepCard
            number="03"
            title="Review"
            description="Check analytics, update notes, and reset your plan for the next study cycle."
          />
        </section>
      </main>
    </div>
  );
}

function StatItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/45 p-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

function PreviewRow({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border/70 bg-background/45 p-3">
      <div className="flex min-w-0 items-center gap-2">
        {icon}
        <p className="truncate text-sm font-semibold">{title}</p>
      </div>
      <p className="truncate pl-3 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/75 p-5 shadow-[0_12px_32px_-24px_rgba(0,0,0,0.5)]">
      <div className="mb-3 inline-flex rounded-lg bg-accent/45 p-2">{icon}</div>
      <h4 className="text-base font-bold">{title}</h4>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

function StepCard({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{number}</p>
      <h4 className="mt-2 text-lg font-bold">{title}</h4>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
