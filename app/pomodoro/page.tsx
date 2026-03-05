"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BackButton } from "@/components/navigation/back-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Coffee,
  Pause,
  Play,
  RefreshCw,
} from "lucide-react";

type Mode = "focus" | "shortBreak" | "longBreak";

type PomodoroSettings = {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartNext: boolean;
};

const SETTINGS_STORAGE_KEY = "pomodoro-settings-v2";
const STATS_STORAGE_KEY = "pomodoro-stats-v2";
const SELECTED_SUBJECT_STORAGE_KEY = "pomodoro-selected-subject-v1";

const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartNext: false,
};

const MODE_LABELS: Record<Mode, string> = {
  focus: "Focus",
  shortBreak: "Short Break",
  longBreak: "Long Break",
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const toSeconds = (mode: Mode, settings: PomodoroSettings) => {
  if (mode === "focus") return settings.focusMinutes * 60;
  if (mode === "shortBreak") return settings.shortBreakMinutes * 60;
  return settings.longBreakMinutes * 60;
};

const formatClock = (seconds: number) => {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

const todayKey = () => new Date().toISOString().slice(0, 10);

type SubjectOption = {
  id: string;
  name: string;
};

export default function PomodoroPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [mode, setMode] = useState<Mode>("focus");
  const [secondsLeft, setSecondsLeft] = useState(() => toSeconds("focus", DEFAULT_SETTINGS));
  const [isRunning, setIsRunning] = useState(false);
  const [focusSessionsCompleted, setFocusSessionsCompleted] = useState(0);
  const [focusMinutesToday, setFocusMinutesToday] = useState(0);
  const [taskLabel, setTaskLabel] = useState("");
  const [statusText, setStatusText] = useState("Ready for your next deep-work block.");
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const selectedSubjectName = useMemo(
    () => subjects.find((subject) => subject.id === selectedSubjectId)?.name ?? null,
    [selectedSubjectId, subjects]
  );

  const logFocusSession = useCallback(
    async (duration: number) => {
      if (!selectedSubjectId) return;

      try {
        const res = await fetch("/api/study-logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ duration, subjectId: selectedSubjectId }),
        });

        if (!res.ok) {
          const message = await res.text();
          throw new Error(message || "Failed to log session");
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not log session.";
        toast({
          title: "Study log failed",
          description: message,
          variant: "destructive",
        });
      }
    },
    [selectedSubjectId, toast]
  );

  const switchMode = useCallback(
    (nextMode: Mode, autoStart = false) => {
      setMode(nextMode);
      setSecondsLeft(toSeconds(nextMode, settings));
      setIsRunning(autoStart);
    },
    [settings]
  );

  const completeCurrentSession = useCallback(
    (countAsCompleted: boolean) => {
      if (mode === "focus") {
        const nextCompletedCount = countAsCompleted ? focusSessionsCompleted + 1 : focusSessionsCompleted;

        if (countAsCompleted) {
          const completedDuration = settings.focusMinutes;
          setFocusSessionsCompleted(nextCompletedCount);
          setFocusMinutesToday((prev) => prev + completedDuration);
          void logFocusSession(completedDuration);
        }

        const shouldLongBreak =
          countAsCompleted &&
          settings.longBreakInterval > 0 &&
          nextCompletedCount > 0 &&
          nextCompletedCount % settings.longBreakInterval === 0;

        switchMode(shouldLongBreak ? "longBreak" : "shortBreak", settings.autoStartNext);
        setStatusText(
          shouldLongBreak
            ? "Strong streak. Take a long break."
            : "Focus block complete. Take a short reset."
        );
        return;
      }

      switchMode("focus", settings.autoStartNext);
      setStatusText("Break complete. Back to deep focus.");
    },
    [focusSessionsCompleted, logFocusSession, mode, settings, switchMode]
  );

  useEffect(() => {
    try {
      const storedSettingsRaw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (storedSettingsRaw) {
        const storedSettings = JSON.parse(storedSettingsRaw) as Partial<PomodoroSettings>;
        setSettings((prev) => ({
          focusMinutes: clamp(storedSettings.focusMinutes ?? prev.focusMinutes, 5, 90),
          shortBreakMinutes: clamp(storedSettings.shortBreakMinutes ?? prev.shortBreakMinutes, 1, 30),
          longBreakMinutes: clamp(storedSettings.longBreakMinutes ?? prev.longBreakMinutes, 5, 60),
          longBreakInterval: clamp(storedSettings.longBreakInterval ?? prev.longBreakInterval, 2, 8),
          autoStartNext: Boolean(storedSettings.autoStartNext),
        }));
      }

      const storedStatsRaw = localStorage.getItem(STATS_STORAGE_KEY);
      if (storedStatsRaw) {
        const storedStats = JSON.parse(storedStatsRaw) as {
          date: string;
          focusMinutes: number;
          focusSessions: number;
        };
        if (storedStats.date === todayKey()) {
          setFocusMinutesToday(clamp(storedStats.focusMinutes ?? 0, 0, 2000));
          setFocusSessionsCompleted(clamp(storedStats.focusSessions ?? 0, 0, 100));
        }
      }
    } catch {
      // Ignore invalid local storage payloads.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    let mounted = true;

    const loadSubjects = async () => {
      setSubjectsLoading(true);
      try {
        const res = await fetch("/api/subjects", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to fetch subjects");

        const data = (await res.json()) as Array<{ id: string; name: string }>;
        const mapped = data
          .filter((subject) => typeof subject.id === "string" && typeof subject.name === "string")
          .map((subject) => ({ id: subject.id, name: subject.name }));

        if (!mounted) return;

        setSubjects(mapped);

        const storedSubjectId = localStorage.getItem(SELECTED_SUBJECT_STORAGE_KEY) ?? "";
        if (storedSubjectId && mapped.some((subject) => subject.id === storedSubjectId)) {
          setSelectedSubjectId(storedSubjectId);
          return;
        }

        setSelectedSubjectId(mapped[0]?.id ?? "");
      } catch {
        if (!mounted) return;
        setSubjects([]);
      } finally {
        if (mounted) setSubjectsLoading(false);
      }
    };

    void loadSubjects();

    return () => {
      mounted = false;
    };
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  }, [hydrated, settings]);

  useEffect(() => {
    if (!hydrated) return;
    if (!selectedSubjectId) {
      localStorage.removeItem(SELECTED_SUBJECT_STORAGE_KEY);
      return;
    }
    localStorage.setItem(SELECTED_SUBJECT_STORAGE_KEY, selectedSubjectId);
  }, [hydrated, selectedSubjectId]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(
      STATS_STORAGE_KEY,
      JSON.stringify({
        date: todayKey(),
        focusMinutes: focusMinutesToday,
        focusSessions: focusSessionsCompleted,
      })
    );
  }, [focusMinutesToday, focusSessionsCompleted, hydrated]);

  useEffect(() => {
    if (isRunning) return;
    setSecondsLeft(toSeconds(mode, settings));
  }, [isRunning, mode, settings]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning || secondsLeft !== 0) return;
    setIsRunning(false);
    completeCurrentSession(true);
  }, [completeCurrentSession, isRunning, secondsLeft]);

  const totalSeconds = toSeconds(mode, settings);
  const progress = totalSeconds === 0 ? 0 : ((totalSeconds - secondsLeft) / totalSeconds) * 100;
  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (progress / 100) * ringCircumference;

  const sessionsIntoCycle = focusSessionsCompleted % settings.longBreakInterval;
  const sessionsUntilLongBreak =
    sessionsIntoCycle === 0 ? settings.longBreakInterval : settings.longBreakInterval - sessionsIntoCycle;

  const modeIcon = useMemo(() => {
    if (mode === "focus") return <Brain className="h-4 w-4 text-primary" />;
    if (mode === "shortBreak") return <Coffee className="h-4 w-4 text-teal-400" />;
    return <Clock3 className="h-4 w-4 text-amber-400" />;
  }, [mode]);

  const updateNumericSetting = (
    key: keyof Omit<PomodoroSettings, "autoStartNext">,
    value: string,
    min: number,
    max: number
  ) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) return;
    setSettings((prev) => ({ ...prev, [key]: clamp(parsed, min, max) }));
  };

  const chooseMode = (nextMode: Mode) => {
    setIsRunning(false);
    switchMode(nextMode, false);
    setStatusText(`Switched to ${MODE_LABELS[nextMode].toLowerCase()} mode.`);
  };

  const resetCurrentMode = () => {
    setIsRunning(false);
    setSecondsLeft(toSeconds(mode, settings));
    setStatusText("Timer reset for current mode.");
  };

  return (
    <div className="space-y-4">
      <BackButton fallbackHref="/dashboard" />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="overflow-hidden border-border/70 bg-card/85">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(36rem_20rem_at_5%_0%,oklch(0.72_0.15_48/.18),transparent_65%),radial-gradient(30rem_20rem_at_100%_0%,oklch(0.62_0.1_166/.16),transparent_62%)]" />
          <CardHeader className="relative space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={mode === "focus" ? "default" : "secondary"}>{MODE_LABELS[mode]}</Badge>
              <Badge variant="outline">{focusSessionsCompleted} focus sessions today</Badge>
              <Badge variant="outline">{selectedSubjectName ? `Auto-log: ${selectedSubjectName}` : "Auto-log off"}</Badge>
              {taskLabel.trim() ? <Badge variant="outline">Task: {taskLabel.trim()}</Badge> : null}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex items-center gap-2 text-xl">
                {modeIcon}
                Pomodoro Focus Engine
              </CardTitle>
              <p className="text-sm text-muted-foreground">{statusText}</p>
            </div>
          </CardHeader>

          <CardContent className="relative space-y-6 pb-8">
            <div className="flex flex-wrap gap-2">
              <Button variant={mode === "focus" ? "default" : "outline"} size="sm" onClick={() => chooseMode("focus")}>
                Focus
              </Button>
              <Button
                variant={mode === "shortBreak" ? "default" : "outline"}
                size="sm"
                onClick={() => chooseMode("shortBreak")}
              >
                Short Break
              </Button>
              <Button
                variant={mode === "longBreak" ? "default" : "outline"}
                size="sm"
                onClick={() => chooseMode("longBreak")}
              >
                Long Break
              </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
              <div className="flex items-center justify-center">
                <div className="relative h-64 w-64">
                  <svg viewBox="0 0 260 260" className="h-full w-full -rotate-90">
                    <circle
                      cx="130"
                      cy="130"
                      r={ringRadius}
                      stroke="currentColor"
                      strokeWidth="14"
                      className="text-border/70"
                      fill="none"
                    />
                    <circle
                      cx="130"
                      cy="130"
                      r={ringRadius}
                      stroke="currentColor"
                      strokeWidth="14"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className={mode === "focus" ? "text-primary" : "text-teal-400"}
                      fill="none"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{MODE_LABELS[mode]}</p>
                    <p className="font-mono text-5xl font-bold tracking-tight">{formatClock(secondsLeft)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{Math.round(progress)}% complete</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-border/70 bg-card/60 p-3">
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Current Task</p>
                  <Input
                    value={taskLabel}
                    onChange={(event) => setTaskLabel(event.target.value)}
                    placeholder="What are you focusing on?"
                    className="mt-2"
                  />
                </div>

                <div className="rounded-xl border border-border/70 bg-card/60 p-3">
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">Cycle Pulse</p>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Focus minutes</span>
                      <span className="font-semibold">{focusMinutesToday}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Sessions until long break</span>
                      <span className="font-semibold">{sessionsUntilLongBreak}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setIsRunning((prev) => !prev)}>
                    {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {isRunning ? "Pause" : "Start"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => completeCurrentSession(false)}>
                    <ChevronRight className="h-4 w-4" />
                    Next
                  </Button>
                  <Button size="sm" variant="ghost" onClick={resetCurrentMode}>
                    <RefreshCw className="h-4 w-4" />
                    Reset
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/80">
          <CardHeader className="space-y-2">
            <CardTitle className="text-lg">Session Settings</CardTitle>
            <p className="text-sm text-muted-foreground">Customize your cadence and keep rhythm consistent.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="focusMinutes">Focus (min)</Label>
                <Input
                  id="focusMinutes"
                  type="number"
                  min={5}
                  max={90}
                  value={settings.focusMinutes}
                  onChange={(event) => updateNumericSetting("focusMinutes", event.target.value, 5, 90)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shortBreakMinutes">Short Break</Label>
                <Input
                  id="shortBreakMinutes"
                  type="number"
                  min={1}
                  max={30}
                  value={settings.shortBreakMinutes}
                  onChange={(event) => updateNumericSetting("shortBreakMinutes", event.target.value, 1, 30)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="longBreakMinutes">Long Break</Label>
                <Input
                  id="longBreakMinutes"
                  type="number"
                  min={5}
                  max={60}
                  value={settings.longBreakMinutes}
                  onChange={(event) => updateNumericSetting("longBreakMinutes", event.target.value, 5, 60)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="longBreakInterval">Long Break Every</Label>
                <Input
                  id="longBreakInterval"
                  type="number"
                  min={2}
                  max={8}
                  value={settings.longBreakInterval}
                  onChange={(event) => updateNumericSetting("longBreakInterval", event.target.value, 2, 8)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="autoLogSubject">Auto-log Subject</Label>
              <Select
                value={selectedSubjectId}
                onValueChange={setSelectedSubjectId}
                disabled={subjectsLoading || subjects.length === 0}
              >
                <SelectTrigger id="autoLogSubject" className="w-full">
                  <SelectValue
                    placeholder={subjectsLoading ? "Loading subjects..." : "Select subject to log into"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Completed focus sessions are logged to this subject automatically.
              </p>
              {!subjectsLoading && subjects.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Create a subject first to enable auto-logging.
                </p>
              ) : null}
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card/60 p-3">
              <Checkbox
                id="autoStartNext"
                checked={settings.autoStartNext}
                onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, autoStartNext: checked === true }))}
              />
              <Label htmlFor="autoStartNext" className="text-sm">
                Auto-start next session
              </Label>
            </div>

            <div className="space-y-2 rounded-lg border border-border/70 bg-card/60 p-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium">Today’s Output</p>
              </div>
              <p className="text-xs text-muted-foreground">
                {focusSessionsCompleted} focus sessions • {focusMinutesToday} minutes logged
              </p>
              <p className="text-xs text-muted-foreground">
                {hydrated ? "Saved locally on this browser." : "Loading saved settings..."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
