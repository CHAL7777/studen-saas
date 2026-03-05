"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format, startOfDay } from "date-fns";
import { CalendarIcon, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export function ExamForm({
  subjects,
  initialSubjectId,
}: {
  subjects: { id: string; name: string }[];
  initialSubjectId?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState(
    initialSubjectId && subjects.some((subject) => subject.id === initialSubjectId) ? initialSubjectId : ""
  );
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const selectedSubjectName = useMemo(
    () => subjects.find((subject) => subject.id === subjectId)?.name ?? null,
    [subjectId, subjects]
  );

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date || !subjectId || !title.trim()) return;
    setLoading(true);

    try {
      const response = await fetch("/api/exams", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          subjectId,
          date,
        }),
      });
      if (!response.ok) throw new Error("Failed to create exam");

      toast({ title: "Exam created" });
      router.push("/exams");
      router.refresh();
    } catch {
      toast({
        title: "Error",
        description: "Could not create exam",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled = loading || !subjectId || !date || !title.trim();

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2 rounded-xl border border-border/70 bg-background/55 p-3 sm:p-4">
        <Label htmlFor="exam-title">Exam Title</Label>
        <Input
          id="exam-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Organic Chemistry Midterm"
          required
          className="bg-card/70"
        />
      </div>

      <div className="space-y-2 rounded-xl border border-border/70 bg-background/55 p-3 sm:p-4">
        <Label>Subject</Label>
        <Select value={subjectId} onValueChange={setSubjectId} required>
          <SelectTrigger className="bg-card/70">
            <SelectValue placeholder="Select a subject" />
          </SelectTrigger>
          <SelectContent>
            {subjects.map((subject) => (
              <SelectItem key={subject.id} value={subject.id}>
                {subject.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2 rounded-xl border border-border/70 bg-background/55 p-3 sm:p-4">
        <Label>Exam Date</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
            >
              {date ? format(date, "PPP") : "Pick a date"}
              <CalendarIcon className="ml-auto h-4 w-4 opacity-60" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              disabled={(day) => startOfDay(day) < startOfDay(new Date())}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="rounded-xl border border-border/70 bg-background/55 p-3">
        <p className="text-xs text-muted-foreground">
          {selectedSubjectName
            ? `Scheduling ${title.trim() || "this exam"} for ${selectedSubjectName}${date ? ` on ${format(date, "PPP")}` : ""}.`
            : "Select a subject and date to generate your exam schedule entry."}
        </p>
      </div>

      <Button type="submit" disabled={isSubmitDisabled} className="w-full">
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
        Create Exam
      </Button>
    </form>
  );
}
