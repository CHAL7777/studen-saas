"use client";

import { useState } from "react";
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths 
} from "date-fns";
import { ChevronLeft, ChevronRight, BookOpen, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

interface Event {
  id: string;
  title: string;
  date: Date;
  type: "exam" | "assignment";
  subjectColor?: string;
}

interface CalendarViewProps {
  events: Event[];
}

export const CalendarView = ({ events }: CalendarViewProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <AnimatePresence mode="wait">
          <motion.h2
            key={format(currentDate, "yyyy-MM")}
            className="text-xl font-bold"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            {format(currentDate, "MMMM yyyy")}
          </motion.h2>
        </AnimatePresence>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <motion.div
        key={format(currentDate, "yyyy-MM")}
        className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-muted"
        initial={{ opacity: 0.7 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div key={day} className="bg-background p-2 text-center text-sm font-semibold text-muted-foreground">
            {day}
          </div>
        ))}
        
        {calendarDays.map((day) => {
          const dayEvents = events.filter((e) => isSameDay(e.date, day));
          
          return (
            <motion.div
              key={day.toString()} 
              className={cn(
                "bg-background min-h-[120px] p-2 hover:bg-muted/50 transition",
                !isSameMonth(day, monthStart) && "text-muted-foreground bg-muted/20"
              )}
              whileHover={{ y: -1 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              <div className="text-right text-sm font-medium mb-1">
                {format(day, "d")}
              </div>
              <div className="space-y-1">
                {dayEvents.map((event) => (
                  <motion.div
                    key={event.id}
                    className="text-xs p-1 rounded border flex items-center gap-1 truncate"
                    style={{ 
                      borderColor: event.subjectColor || "var(--border)",
                      backgroundColor: event.subjectColor ? `${event.subjectColor}15` : "var(--card)"
                    }}
                    whileHover={{ scale: 1.02 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                  >
                    {event.type === "exam" ? (
                      <AlertCircle className="h-3 w-3 text-primary" />
                    ) : (
                      <BookOpen className="h-3 w-3 text-accent-foreground" />
                    )}
                    <span className="truncate">{event.title}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
};
