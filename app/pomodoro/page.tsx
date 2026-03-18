"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

type SubjectOption = {
  id: string;
  name: string;
};

type PomodoroTimerState = {
  mode: Mode;
  secondsLeft: number;
  sessionDurationSeconds: number;
  isRunning: boolean;
  endTimeMs: number | null;
  focusSessionsCompleted: number;
  focusMinutesToday: number;
  taskLabel: string;
  statusText: string;
};

type PendingFocusLog = {
  duration: number;
  subjectId: string;
  queuedAt: number;
};

type ResolvedPomodoroTimerState = PomodoroTimerState & {
  completedFocusDurations: number[];
};

const SETTINGS_STORAGE_KEY = "pomodoro-settings-v2";
const STATS_STORAGE_KEY = "pomodoro-stats-v2";
const SELECTED_SUBJECT_STORAGE_KEY = "pomodoro-selected-subject-v1";
const TIMER_STORAGE_KEY = "pomodoro-timer-v3";
const PENDING_FOCUS_LOGS_STORAGE_KEY = "pomodoro-pending-focus-logs-v1";
const MAX_TIMER_SECONDS = 24 * 60 * 60;
const MAX_TIMER_ADVANCE_STEPS = 32;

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

const isMode = (value: unknown): value is Mode =>
  value === "focus" || value === "shortBreak" || value === "longBreak";

const createDefaultTimerState = (settings: PomodoroSettings): PomodoroTimerState => {
  const focusSeconds = toSeconds("focus", settings);

  return {
    mode: "focus",
    secondsLeft: focusSeconds,
    sessionDurationSeconds: focusSeconds,
    isRunning: false,
    endTimeMs: null,
    focusSessionsCompleted: 0,
    focusMinutesToday: 0,
    taskLabel: "",
    statusText: "Ready for your next deep-work block.",
  };
};

const resolveTimerStateFromClock = (
  state: PomodoroTimerState,
  settings: PomodoroSettings,
  nowMs: number
): ResolvedPomodoroTimerState => {
  let nextState: PomodoroTimerState = {
    ...state,
    sessionDurationSeconds: clamp(
      Math.round(state.sessionDurationSeconds || toSeconds(state.mode, settings)),
      1,
      MAX_TIMER_SECONDS
    ),
    secondsLeft: clamp(Math.round(state.secondsLeft), 0, MAX_TIMER_SECONDS),
    isRunning: state.isRunning && state.endTimeMs !== null,
    endTimeMs: state.isRunning && state.endTimeMs !== null ? state.endTimeMs : null,
  };
  const completedFocusDurations: number[] = [];

  if (!nextState.isRunning || nextState.endTimeMs === null) {
    return {
      ...nextState,
      secondsLeft: clamp(nextState.secondsLeft, 0, nextState.sessionDurationSeconds),
      completedFocusDurations,
    };
  }

  let safetyCounter = 0;

  while (nextState.isRunning && nextState.endTimeMs !== null && nowMs >= nextState.endTimeMs) {
    safetyCounter += 1;

    if (safetyCounter > MAX_TIMER_ADVANCE_STEPS) {
      nextState = {
        ...nextState,
        isRunning: false,
        endTimeMs: null,
        secondsLeft: nextState.sessionDurationSeconds,
        statusText: "Timer was paused after a long background gap. Resume when ready.",
      };
      break;
    }

    if (nextState.mode === "focus") {
      const completedDurationMinutes = Math.max(1, Math.round(nextState.sessionDurationSeconds / 60));
      const nextCompletedCount = nextState.focusSessionsCompleted + 1;
      const shouldLongBreak =
        settings.longBreakInterval > 0 &&
        nextCompletedCount > 0 &&
        nextCompletedCount % settings.longBreakInterval === 0;
      const nextMode: Mode = shouldLongBreak ? "longBreak" : "shortBreak";
      const nextDurationSeconds = toSeconds(nextMode, settings);

      completedFocusDurations.push(completedDurationMinutes);
      nextState = {
        ...nextState,
        mode: nextMode,
        sessionDurationSeconds: nextDurationSeconds,
        secondsLeft: nextDurationSeconds,
        focusSessionsCompleted: nextCompletedCount,
        focusMinutesToday: nextState.focusMinutesToday + completedDurationMinutes,
        statusText: shouldLongBreak
          ? "Strong streak. Take a long break."
          : "Focus block complete. Take a short reset.",
      };
    } else {
      const nextDurationSeconds = toSeconds("focus", settings);
      nextState = {
        ...nextState,
        mode: "focus",
        sessionDurationSeconds: nextDurationSeconds,
        secondsLeft: nextDurationSeconds,
        statusText: "Break complete. Back to deep focus.",
      };
    }

    if (!settings.autoStartNext) {
      nextState = {
        ...nextState,
        isRunning: false,
        endTimeMs: null,
      };
      break;
    }

    nextState = {
      ...nextState,
      isRunning: true,
      endTimeMs: (nextState.endTimeMs ?? nowMs) + nextState.sessionDurationSeconds * 1000,
    };
  }

  if (nextState.isRunning && nextState.endTimeMs !== null) {
    nextState = {
      ...nextState,
      secondsLeft: Math.max(0, Math.ceil((nextState.endTimeMs - nowMs) / 1000)),
    };
  }

  return {
    ...nextState,
    completedFocusDurations,
  };
};

const readPendingFocusLogs = (): PendingFocusLog[] => {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(PENDING_FOCUS_LOGS_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as PendingFocusLog[];
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (entry) =>
        entry &&
        typeof entry.duration === "number" &&
        Number.isFinite(entry.duration) &&
        entry.duration > 0 &&
        typeof entry.subjectId === "string" &&
        entry.subjectId.trim().length > 0 &&
        typeof entry.queuedAt === "number" &&
        Number.isFinite(entry.queuedAt)
    );
  } catch {
    return [];
  }
};

const writePendingFocusLogs = (entries: PendingFocusLog[]) => {
  if (typeof window === "undefined") return;

  if (entries.length === 0) {
    localStorage.removeItem(PENDING_FOCUS_LOGS_STORAGE_KEY);
    return;
  }

  localStorage.setItem(PENDING_FOCUS_LOGS_STORAGE_KEY, JSON.stringify(entries));
};

export default function PomodoroPage() {
  const { toast } = useToast();
  const defaultTimerState = createDefaultTimerState(DEFAULT_SETTINGS);
  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [mode, setMode] = useState<Mode>(defaultTimerState.mode);
  const [secondsLeft, setSecondsLeft] = useState(defaultTimerState.secondsLeft);
  const [sessionDurationSeconds, setSessionDurationSeconds] = useState(
    defaultTimerState.sessionDurationSeconds
  );
  const [isRunning, setIsRunning] = useState(defaultTimerState.isRunning);
  const [endTimeMs, setEndTimeMs] = useState<number | null>(defaultTimerState.endTimeMs);
  const [focusSessionsCompleted, setFocusSessionsCompleted] = useState(
    defaultTimerState.focusSessionsCompleted
  );
  const [focusMinutesToday, setFocusMinutesToday] = useState(defaultTimerState.focusMinutesToday);
  const [taskLabel, setTaskLabel] = useState(defaultTimerState.taskLabel);
  const [statusText, setStatusText] = useState(defaultTimerState.statusText);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const latestTimerStateRef = useRef<PomodoroTimerState>(defaultTimerState);
  const isFlushingLogsRef = useRef(false);

  useEffect(() => {
    latestTimerStateRef.current = {
      mode,
      secondsLeft,
      sessionDurationSeconds,
      isRunning,
      endTimeMs,
      focusSessionsCompleted,
      focusMinutesToday,
      taskLabel,
      statusText,
    };
  }, [
    endTimeMs,
    focusMinutesToday,
    focusSessionsCompleted,
    isRunning,
    mode,
    secondsLeft,
    sessionDurationSeconds,
    statusText,
    taskLabel,
  ]);

  const selectedSubjectName = useMemo(
    () => subjects.find((subject) => subject.id === selectedSubjectId)?.name ?? null,
    [selectedSubjectId, subjects]
  );

  const sendStudyLog = useCallback(
    async (duration: number, subjectId: string, options?: { silent?: boolean }) => {
      if (!subjectId) return false;

      try {
        const res = await fetch("/api/study-logs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ duration, subjectId }),
        });

        if (!res.ok) {
          const message = await res.text();
          throw new Error(message || "Failed to log session");
        }

        return true;
      } catch (error) {
        if (!options?.silent) {
          const message = error instanceof Error ? error.message : "Could not log session.";
          toast({
            title: "Study log failed",
            description: message,
            variant: "destructive",
          });
        }

        return false;
      }
    },
    [toast]
  );

  const enqueuePendingFocusLogs = useCallback((durations: number[], subjectId: string) => {
    if (!subjectId || durations.length === 0) return;

    const queue = readPendingFocusLogs();
    queue.push(
      ...durations.map((duration) => ({
        duration,
        subjectId,
        queuedAt: Date.now(),
      }))
    );
    writePendingFocusLogs(queue);
  }, []);

  const flushPendingFocusLogs = useCallback(async () => {
    if (!hydrated || isFlushingLogsRef.current) return;

    const queue = readPendingFocusLogs();
    if (queue.length === 0) return;

    isFlushingLogsRef.current = true;

    try {
      const remaining: PendingFocusLog[] = [];

      for (const entry of queue) {
        const logged = await sendStudyLog(entry.duration, entry.subjectId, { silent: true });
        if (!logged) remaining.push(entry);
      }

      writePendingFocusLogs(remaining);
    } finally {
      isFlushingLogsRef.current = false;
    }
  }, [hydrated, sendStudyLog]);

  const switchMode = useCallback(
    (nextMode: Mode, autoStart = false, startAtMs = Date.now()) => {
      const nextDurationSeconds = toSeconds(nextMode, settings);

      setMode(nextMode);
      setSessionDurationSeconds(nextDurationSeconds);
      setSecondsLeft(nextDurationSeconds);
      setIsRunning(autoStart);
      setEndTimeMs(autoStart ? startAtMs + nextDurationSeconds * 1000 : null);
    },
    [settings]
  );

  const completeCurrentSession = useCallback(
    (countAsCompleted: boolean) => {
      if (mode === "focus") {
        const completedDurationMinutes = Math.max(1, Math.round(sessionDurationSeconds / 60));
        const nextCompletedCount = countAsCompleted
          ? focusSessionsCompleted + 1
          : focusSessionsCompleted;

        if (countAsCompleted) {
          setFocusSessionsCompleted(nextCompletedCount);
          setFocusMinutesToday((prev) => prev + completedDurationMinutes);
          enqueuePendingFocusLogs([completedDurationMinutes], selectedSubjectId);
          void flushPendingFocusLogs();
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
    [
      enqueuePendingFocusLogs,
      flushPendingFocusLogs,
      focusSessionsCompleted,
      mode,
      selectedSubjectId,
      sessionDurationSeconds,
      settings,
      switchMode,
    ]
  );

  const synchronizeTimerFromClock = useCallback(() => {
    if (!hydrated) return;

    const currentState = latestTimerStateRef.current;
    const resolvedState = resolveTimerStateFromClock(currentState, settings, Date.now());
    const hasStateChanged =
      resolvedState.mode !== currentState.mode ||
      resolvedState.secondsLeft !== currentState.secondsLeft ||
      resolvedState.sessionDurationSeconds !== currentState.sessionDurationSeconds ||
      resolvedState.isRunning !== currentState.isRunning ||
      resolvedState.endTimeMs !== currentState.endTimeMs ||
      resolvedState.focusSessionsCompleted !== currentState.focusSessionsCompleted ||
      resolvedState.focusMinutesToday !== currentState.focusMinutesToday ||
      resolvedState.statusText !== currentState.statusText;

    if (!hasStateChanged && resolvedState.completedFocusDurations.length === 0) {
      return;
    }

    latestTimerStateRef.current = {
      mode: resolvedState.mode,
      secondsLeft: resolvedState.secondsLeft,
      sessionDurationSeconds: resolvedState.sessionDurationSeconds,
      isRunning: resolvedState.isRunning,
      endTimeMs: resolvedState.endTimeMs,
      focusSessionsCompleted: resolvedState.focusSessionsCompleted,
      focusMinutesToday: resolvedState.focusMinutesToday,
      taskLabel: resolvedState.taskLabel,
      statusText: resolvedState.statusText,
    };

    if (resolvedState.completedFocusDurations.length > 0) {
      const storedSubjectId =
        selectedSubjectId ||
        (typeof window !== "undefined"
          ? localStorage.getItem(SELECTED_SUBJECT_STORAGE_KEY) ?? ""
          : "");

      enqueuePendingFocusLogs(resolvedState.completedFocusDurations, storedSubjectId);
      void flushPendingFocusLogs();
    }

    setMode(resolvedState.mode);
    setSecondsLeft(resolvedState.secondsLeft);
    setSessionDurationSeconds(resolvedState.sessionDurationSeconds);
    setIsRunning(resolvedState.isRunning);
    setEndTimeMs(resolvedState.endTimeMs);
    setFocusSessionsCompleted(resolvedState.focusSessionsCompleted);
    setFocusMinutesToday(resolvedState.focusMinutesToday);
    setStatusText(resolvedState.statusText);
  }, [
    enqueuePendingFocusLogs,
    flushPendingFocusLogs,
    hydrated,
    selectedSubjectId,
    settings,
  ]);

  useEffect(() => {
    try {
      let nextSettings = DEFAULT_SETTINGS;

      const storedSettingsRaw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (storedSettingsRaw) {
        const storedSettings = JSON.parse(storedSettingsRaw) as Partial<PomodoroSettings>;
        nextSettings = {
          focusMinutes: clamp(storedSettings.focusMinutes ?? DEFAULT_SETTINGS.focusMinutes, 5, 90),
          shortBreakMinutes: clamp(
            storedSettings.shortBreakMinutes ?? DEFAULT_SETTINGS.shortBreakMinutes,
            1,
            30
          ),
          longBreakMinutes: clamp(
            storedSettings.longBreakMinutes ?? DEFAULT_SETTINGS.longBreakMinutes,
            5,
            60
          ),
          longBreakInterval: clamp(
            storedSettings.longBreakInterval ?? DEFAULT_SETTINGS.longBreakInterval,
            2,
            8
          ),
          autoStartNext: Boolean(storedSettings.autoStartNext),
        };
      }

      let restoredFocusMinutesToday = 0;
      let restoredFocusSessionsCompleted = 0;
      const storedStatsRaw = localStorage.getItem(STATS_STORAGE_KEY);

      if (storedStatsRaw) {
        const storedStats = JSON.parse(storedStatsRaw) as {
          date: string;
          focusMinutes: number;
          focusSessions: number;
        };

        if (storedStats.date === todayKey()) {
          restoredFocusMinutesToday = clamp(storedStats.focusMinutes ?? 0, 0, 2000);
          restoredFocusSessionsCompleted = clamp(storedStats.focusSessions ?? 0, 0, 100);
        }
      }

      let resolvedTimerState: ResolvedPomodoroTimerState = {
        ...createDefaultTimerState(nextSettings),
        focusMinutesToday: restoredFocusMinutesToday,
        focusSessionsCompleted: restoredFocusSessionsCompleted,
        completedFocusDurations: [],
      };

      const storedTimerRaw = localStorage.getItem(TIMER_STORAGE_KEY);
      if (storedTimerRaw) {
        const storedTimer = JSON.parse(storedTimerRaw) as Partial<PomodoroTimerState>;
        const storedMode = isMode(storedTimer.mode) ? storedTimer.mode : "focus";
        const fallbackDuration = toSeconds(storedMode, nextSettings);
        const sessionDurationSeconds = clamp(
          typeof storedTimer.sessionDurationSeconds === "number"
            ? Math.round(storedTimer.sessionDurationSeconds)
            : fallbackDuration,
          1,
          MAX_TIMER_SECONDS
        );
        const sanitizedTimerState: PomodoroTimerState = {
          mode: storedMode,
          secondsLeft: clamp(
            typeof storedTimer.secondsLeft === "number"
              ? Math.round(storedTimer.secondsLeft)
              : sessionDurationSeconds,
            0,
            sessionDurationSeconds
          ),
          sessionDurationSeconds,
          isRunning: Boolean(storedTimer.isRunning),
          endTimeMs:
            typeof storedTimer.endTimeMs === "number" && Number.isFinite(storedTimer.endTimeMs)
              ? storedTimer.endTimeMs
              : null,
          focusSessionsCompleted: restoredFocusSessionsCompleted,
          focusMinutesToday: restoredFocusMinutesToday,
          taskLabel: typeof storedTimer.taskLabel === "string" ? storedTimer.taskLabel : "",
          statusText:
            typeof storedTimer.statusText === "string" && storedTimer.statusText.trim().length > 0
              ? storedTimer.statusText
              : "Ready for your next deep-work block.",
        };

        resolvedTimerState = resolveTimerStateFromClock(
          sanitizedTimerState,
          nextSettings,
          Date.now()
        );

        const storedSubjectId = localStorage.getItem(SELECTED_SUBJECT_STORAGE_KEY) ?? "";
        enqueuePendingFocusLogs(resolvedTimerState.completedFocusDurations, storedSubjectId);
      }

      setSettings(nextSettings);
      setMode(resolvedTimerState.mode);
      setSecondsLeft(resolvedTimerState.secondsLeft);
      setSessionDurationSeconds(resolvedTimerState.sessionDurationSeconds);
      setIsRunning(resolvedTimerState.isRunning);
      setEndTimeMs(resolvedTimerState.endTimeMs);
      setFocusSessionsCompleted(resolvedTimerState.focusSessionsCompleted);
      setFocusMinutesToday(resolvedTimerState.focusMinutesToday);
      setTaskLabel(resolvedTimerState.taskLabel);
      setStatusText(resolvedTimerState.statusText);
    } catch {
      // Ignore invalid local storage payloads.
    } finally {
      setHydrated(true);
    }
  }, [enqueuePendingFocusLogs]);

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
    if (!hydrated) return;

    localStorage.setItem(
      TIMER_STORAGE_KEY,
      JSON.stringify({
        mode,
        secondsLeft,
        sessionDurationSeconds,
        isRunning,
        endTimeMs,
        focusSessionsCompleted,
        focusMinutesToday,
        taskLabel,
        statusText,
      } satisfies PomodoroTimerState)
    );
  }, [
    endTimeMs,
    focusMinutesToday,
    focusSessionsCompleted,
    hydrated,
    isRunning,
    mode,
    secondsLeft,
    sessionDurationSeconds,
    statusText,
    taskLabel,
  ]);

  useEffect(() => {
    if (!hydrated) return;

    void flushPendingFocusLogs();

    const retryFlush = () => {
      void flushPendingFocusLogs();
    };

    window.addEventListener("online", retryFlush);
    window.addEventListener("focus", retryFlush);

    return () => {
      window.removeEventListener("online", retryFlush);
      window.removeEventListener("focus", retryFlush);
    };
  }, [flushPendingFocusLogs, hydrated]);

  useEffect(() => {
    if (!hydrated) return;

    synchronizeTimerFromClock();

    if (!isRunning) return;

    const intervalId = window.setInterval(() => {
      synchronizeTimerFromClock();
    }, 1000);

    const syncNow = () => {
      synchronizeTimerFromClock();
    };

    window.addEventListener("focus", syncNow);
    window.addEventListener("pageshow", syncNow);
    window.addEventListener("storage", syncNow);
    document.addEventListener("visibilitychange", syncNow);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", syncNow);
      window.removeEventListener("pageshow", syncNow);
      window.removeEventListener("storage", syncNow);
      document.removeEventListener("visibilitychange", syncNow);
    };
  }, [hydrated, isRunning, synchronizeTimerFromClock]);

  const totalSeconds = sessionDurationSeconds;
  const progress =
    totalSeconds === 0 ? 0 : ((totalSeconds - secondsLeft) / totalSeconds) * 100;
  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (progress / 100) * ringCircumference;

  const sessionsIntoCycle =
    settings.longBreakInterval > 0 ? focusSessionsCompleted % settings.longBreakInterval : 0;
  const sessionsUntilLongBreak =
    settings.longBreakInterval <= 0
      ? 0
      : sessionsIntoCycle === 0
        ? settings.longBreakInterval
        : settings.longBreakInterval - sessionsIntoCycle;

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

    const nextSettings = {
      ...settings,
      [key]: clamp(parsed, min, max),
    };

    setSettings(nextSettings);

    if (!isRunning) {
      const nextDurationSeconds = toSeconds(mode, nextSettings);
      setSessionDurationSeconds(nextDurationSeconds);
      setSecondsLeft(nextDurationSeconds);
      setEndTimeMs(null);
    }
  };

  const chooseMode = (nextMode: Mode) => {
    switchMode(nextMode, false);
    setStatusText(`Switched to ${MODE_LABELS[nextMode].toLowerCase()} mode.`);
  };

  const resetCurrentMode = () => {
    const nextDurationSeconds = toSeconds(mode, settings);
    setIsRunning(false);
    setEndTimeMs(null);
    setSessionDurationSeconds(nextDurationSeconds);
    setSecondsLeft(nextDurationSeconds);
    setStatusText("Timer reset for current mode.");
  };

  const toggleRunning = () => {
    if (isRunning) {
      setIsRunning(false);
      setEndTimeMs(null);
      setStatusText("Timer paused. Resume when you are ready.");
      return;
    }

    if (secondsLeft <= 0) {
      completeCurrentSession(true);
      return;
    }

    const nextEndTimeMs = Date.now() + secondsLeft * 1000;
    setIsRunning(true);
    setEndTimeMs(nextEndTimeMs);
    setStatusText("Timer is live and will keep counting in the background.");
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
              <Badge variant="outline">Runs in background</Badge>
              <Badge variant="outline">{focusSessionsCompleted} focus sessions today</Badge>
              <Badge variant="outline">
                {selectedSubjectName ? `Auto-log: ${selectedSubjectName}` : "Auto-log off"}
              </Badge>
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
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {MODE_LABELS[mode]}
                    </p>
                    <p className="font-mono text-5xl font-bold tracking-tight">
                      {formatClock(secondsLeft)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {Math.round(progress)}% complete
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-border/70 bg-card/60 p-3">
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
                    Current Task
                  </p>
                  <Input
                    value={taskLabel}
                    onChange={(event) => setTaskLabel(event.target.value)}
                    placeholder="What are you focusing on?"
                    className="mt-2"
                  />
                </div>

                <div className="rounded-xl border border-border/70 bg-card/60 p-3">
                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
                    Cycle Pulse
                  </p>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Focus minutes</span>
                      <span className="font-semibold">{focusMinutesToday}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Sessions until long break</span>
                      <span className="font-semibold">{sessionsUntilLongBreak}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Background timing</span>
                      <span className="font-semibold">{isRunning ? "Active" : "Ready"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={toggleRunning}>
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
            <p className="text-sm text-muted-foreground">
              Customize your cadence and keep rhythm consistent.
            </p>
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
                  onChange={(event) =>
                    updateNumericSetting("focusMinutes", event.target.value, 5, 90)
                  }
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
                  onChange={(event) =>
                    updateNumericSetting("shortBreakMinutes", event.target.value, 1, 30)
                  }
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
                  onChange={(event) =>
                    updateNumericSetting("longBreakMinutes", event.target.value, 5, 60)
                  }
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
                  onChange={(event) =>
                    updateNumericSetting("longBreakInterval", event.target.value, 2, 8)
                  }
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
                onCheckedChange={(checked) =>
                  setSettings((prev) => ({ ...prev, autoStartNext: checked === true }))
                }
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
                {hydrated
                  ? "Timer state is saved locally and resumes from real time."
                  : "Loading saved settings..."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
