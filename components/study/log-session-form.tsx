"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Timer } from "lucide-react";

export function LogSessionForm({ subjects }: { subjects: { id: string, name: string }[] }) {
  const [duration, setDuration] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/study-logs", {
        method: "POST",
        body: JSON.stringify({ duration: parseInt(duration), subjectId }),
      });

      if (!res.ok) throw new Error();

      toast({ title: "Session Logged!", description: `Added ${duration} mins of study.` });
      setDuration("");
      router.refresh();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card/80 p-4 backdrop-blur-sm">
      <div className="flex items-center gap-2 font-semibold">
        <Timer className="w-4 h-4 text-primary" />
        Log Study Time
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Select onValueChange={setSubjectId} required>
          <SelectTrigger>
            <SelectValue placeholder="Subject" />
          </SelectTrigger>
          <SelectContent>
            {subjects.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input 
          type="number" 
          placeholder="Mins" 
          value={duration} 
          onChange={(e) => setDuration(e.target.value)} 
          required 
        />
      </div>
      <Button disabled={loading || !subjectId} size="sm">
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Session"}
      </Button>
    </form>
  );
}
