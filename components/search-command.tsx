"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, CalendarDays, FileText, Plus, Search, Sparkles, TimerReset } from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { getActiveWorkspaceNavItem, isWorkspaceRouteActive, workspaceNavSections } from "@/lib/navigation";

type SearchCommandProps = {
  variant?: "full" | "icon" | "dock";
  className?: string;
};

const quickActions = [
  {
    href: "/subjects/new",
    label: "New Subject",
    description: "Create a new course workspace",
    icon: BookOpen,
    colorClass: "text-teal-300",
  },
  {
    href: "/assignments/new",
    label: "New Assignment",
    description: "Capture a task and due date",
    icon: FileText,
    colorClass: "text-rose-300",
  },
  {
    href: "/exams/new",
    label: "New Exam",
    description: "Add a revision milestone",
    icon: CalendarDays,
    colorClass: "text-orange-300",
  },
  {
    href: "/notes/new",
    label: "New Note",
    description: "Write down study insights",
    icon: Sparkles,
    colorClass: "text-emerald-300",
  },
];

export function SearchCommand({ variant = "full", className }: SearchCommandProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const activeItem = pathname ? getActiveWorkspaceNavItem(pathname) : null;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const runCommand = (command: () => void) => {
    setOpen(false);
    command();
  };

  const isIconTrigger = variant === "icon";
  const isDockTrigger = variant === "dock";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          isDockTrigger
            ? "surface-panel flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[1.35rem] px-2 py-2.5 text-[11px] font-semibold text-muted-foreground transition hover:-translate-y-0.5 hover:text-foreground"
            : isIconTrigger
              ? "surface-panel inline-flex h-10 w-10 items-center justify-center rounded-2xl text-muted-foreground transition hover:-translate-y-0.5 hover:text-foreground"
              : "surface-panel relative flex w-full max-w-[360px] items-center gap-2 rounded-[1.15rem] px-3 py-2.5 text-sm text-muted-foreground transition hover:-translate-y-0.5 hover:text-foreground",
          className
        )}
        aria-label="Search pages and quick actions"
      >
        <Search className="h-4 w-4" />
        {isDockTrigger ? (
          <span>Search</span>
        ) : isIconTrigger ? (
          <span className="sr-only">Search</span>
        ) : (
          <>
            <span className="flex-1 text-left">
              {activeItem ? `Jump from ${activeItem.label.toLowerCase()}...` : "Search pages and actions..."}
            </span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center rounded border border-border/70 bg-secondary/80 px-1.5 font-mono text-[10px] font-medium opacity-100">
              Ctrl K
            </kbd>
          </>
        )}
      </button>
      <CommandDialog open={open} onOpenChange={setOpen} className="surface-panel-strong rounded-[1.6rem] border-0 bg-transparent">
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {workspaceNavSections.map((section, sectionIndex) => (
            <div key={section.title}>
              {sectionIndex > 0 ? <CommandSeparator /> : null}
              <CommandGroup heading={section.title}>
                {section.items.map((item) => (
                  <CommandItem
                    key={item.href}
                    value={`${item.label} ${item.description}`}
                    onSelect={() => runCommand(() => router.push(item.href))}
                  >
                    <item.icon className={cn("mr-2 h-4 w-4 shrink-0", item.colorClass)} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span>{item.label}</span>
                      <span className="truncate text-xs text-muted-foreground">{item.description}</span>
                    </div>
                    {pathname && isWorkspaceRouteActive(pathname, item.href) ? (
                      <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                        Current
                      </span>
                    ) : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            </div>
          ))}
          <CommandSeparator />
          <CommandGroup heading="Quick Actions">
            {quickActions.map((action) => (
              <CommandItem
                key={action.href}
                value={`${action.label} ${action.description}`}
                onSelect={() => runCommand(() => router.push(action.href))}
              >
                <action.icon className={cn("mr-2 h-4 w-4 shrink-0", action.colorClass)} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span>{action.label}</span>
                  <span className="truncate text-xs text-muted-foreground">{action.description}</span>
                </div>
                <Plus className="h-3.5 w-3.5 text-muted-foreground" />
              </CommandItem>
            ))}
            <CommandItem onSelect={() => runCommand(() => router.push("/pomodoro"))}>
              <TimerReset className="mr-2 h-4 w-4 text-cyan-300" />
              <div className="flex flex-1 flex-col">
                <span>Start Focus Session</span>
                <span className="text-xs text-muted-foreground">Jump straight into the pomodoro timer</span>
              </div>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
