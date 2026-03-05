"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import type { CheckedState } from "@radix-ui/react-checkbox";

interface AssignmentItemProps {
  id: string;
  title: string;
  completed: boolean;
  subjectName: string;
}

export const AssignmentItem = ({ id, title, completed, subjectName }: AssignmentItemProps) => {
  const router = useRouter();
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const onToggle = async (checked: CheckedState) => {
    if (checked === "indeterminate") return;

    setIsUpdating(true);
    try {
      await fetch(`/api/assignments/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: checked }),
      });
      router.refresh();
    } catch {
      toast({ title: "Error", variant: "destructive" });
    } finally {
      setIsUpdating(false);
    }
  };

  const onDelete = async () => {
    setIsDeleting(true);
    try {
      await fetch(`/api/assignments/${id}`, { method: "DELETE" });
      toast({ title: "Assignment deleted" });
      router.refresh();
    } catch {
      toast({ title: "Error deleting assignment", variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, scale: 1.005 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn(
        "flex items-center justify-between rounded-lg border p-4 shadow-sm transition",
        completed ? "border-accent/40 bg-accent/20" : "bg-card/80"
      )}
    >
      <div className="flex items-center gap-4">
        <Checkbox checked={completed} onCheckedChange={onToggle} disabled={isUpdating} />
        <div className="flex flex-col">
          <span
            className={cn(
              "font-medium transition-colors",
              completed && "line-through text-muted-foreground"
            )}
          >
            {title}
          </span>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{subjectName}</span>
            <Badge variant={completed ? "secondary" : "outline"} className="text-[10px] uppercase">
              {completed ? "done" : "pending"}
            </Badge>
          </div>
        </div>
      </div>
      <motion.div whileTap={{ scale: 0.94 }}>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          disabled={isDeleting}
          className="text-muted-foreground hover:text-destructive"
        >
          {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </Button>
      </motion.div>
    </motion.div>
  );
};
