"use client";

import { Badge } from "@/components/ui/badge";
import { BackButton } from "@/components/navigation/back-button";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIMES = ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"];

export default function StudyPlannerPage() {
  return (
    <div className="space-y-6">
      <BackButton fallbackHref="/dashboard" />
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-bold tracking-tight">Weekly Study Plan</h2>
        <p className="text-muted-foreground">Strategize your deep work sessions for the week.</p>
      </div>

      <div className="rounded-xl border border-border/70 bg-card/80 text-card-foreground shadow-[0_14px_34px_-22px_rgba(0,0,0,0.45)] backdrop-blur-sm">
        <div className="grid grid-cols-8 border-b">
          <div className="bg-muted/55 p-4 text-center text-sm font-bold border-r">Time</div>
          {DAYS.map(day => (
            <div key={day} className="p-4 font-bold text-sm text-center border-r last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        {TIMES.map((time, i) => (
          <div key={time} className="grid grid-cols-8 border-b last:border-b-0">
            <div className="p-4 border-r text-xs font-medium text-muted-foreground text-center bg-muted/20">
              {time}
            </div>
            {DAYS.map((_, j) => (
              <div key={j} className="min-h-[80px] border-r p-2 transition-colors hover:bg-muted/40 last:border-r-0">
                 {/* Example logic for rendering blocks could go here */}
                 {i === 1 && j === 0 && (
                    <Badge className="w-full justify-center bg-primary text-primary-foreground hover:bg-primary/90">
                      Calculus
                    </Badge>
                 )}
                 {i === 3 && j === 2 && (
                    <Badge className="w-full justify-center bg-accent text-accent-foreground hover:bg-accent/85">
                      History
                    </Badge>
                 )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
