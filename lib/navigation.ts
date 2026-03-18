import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  FileText,
  LayoutDashboard,
  NotebookPen,
  Sparkles,
  TimerReset,
  Users,
} from "lucide-react";

export type WorkspaceNavItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  colorClass: string;
};

type WorkspaceNavSection = {
  title: string;
  items: WorkspaceNavItem[];
};

type WorkspaceRouteMeta = {
  href: string;
  label: string;
  description: string;
};

const workspaceRouteMatches: WorkspaceRouteMeta[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    description: "Track priorities, workload pressure, and current momentum.",
  },
  {
    href: "/subjects",
    label: "Subjects",
    description: "Organize subjects, workload coverage, and linked study assets.",
  },
  {
    href: "/assignments",
    label: "Assignments",
    description: "Manage due dates, priority queues, and completion flow.",
  },
  {
    href: "/exams",
    label: "Exams",
    description: "Balance upcoming exams, deadlines, and revision readiness.",
  },
  {
    href: "/notes",
    label: "Notes",
    description: "Capture study knowledge, revise summaries, and keep notes fresh.",
  },
  {
    href: "/analytics",
    label: "Analytics",
    description: "Review study consistency, completion rate, and subject performance.",
  },
  {
    href: "/study-planner",
    label: "Study Planner",
    description: "Lay out a weekly plan with deliberate focus blocks and recovery space.",
  },
  {
    href: "/pomodoro",
    label: "Pomodoro",
    description: "Run focus sessions, log study time, and manage deep-work cycles.",
  },
  {
    href: "/ai",
    label: "AI Tutor",
    description: "Get study help, summaries, and structured revision support.",
  },
  {
    href: "/groups",
    label: "Groups",
    description: "Collaborate with peers, invite members, and keep accountability visible.",
  },
  {
    href: "/forms",
    label: "Assignments",
    description: "Capture coursework details and deadlines quickly.",
  },
];

export const workspaceNavSections: WorkspaceNavSection[] = [
  {
    title: "Workspace",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        description: "Overview, momentum, and next steps",
        icon: LayoutDashboard,
        colorClass: "text-amber-300",
      },
      {
        href: "/subjects",
        label: "Subjects",
        description: "Courses, structure, and linked work",
        icon: BookOpen,
        colorClass: "text-teal-300",
      },
      {
        href: "/assignments",
        label: "Assignments",
        description: "Tasks, due dates, and priority",
        icon: FileText,
        colorClass: "text-rose-300",
      },
      {
        href: "/exams",
        label: "Exams",
        description: "Milestones, deadlines, and readiness",
        icon: CalendarDays,
        colorClass: "text-orange-300",
      },
      {
        href: "/notes",
        label: "Notes",
        description: "Knowledge base and revision summaries",
        icon: NotebookPen,
        colorClass: "text-emerald-300",
      },
    ],
  },
  {
    title: "Planning",
    items: [
      {
        href: "/analytics",
        label: "Analytics",
        description: "Study trends and execution signals",
        icon: BarChart3,
        colorClass: "text-sky-300",
      },
      {
        href: "/study-planner",
        label: "Study Planner",
        description: "Weekly sessions and workload mapping",
        icon: Sparkles,
        colorClass: "text-lime-300",
      },
      {
        href: "/pomodoro",
        label: "Pomodoro",
        description: "Focus timer and session logging",
        icon: TimerReset,
        colorClass: "text-cyan-300",
      },
    ],
  },
  {
    title: "Support",
    items: [
      {
        href: "/ai",
        label: "AI Tutor",
        description: "Prompts, summaries, and study help",
        icon: BrainCircuit,
        colorClass: "text-primary",
      },
      {
        href: "/groups",
        label: "Groups",
        description: "Peer collaboration and accountability",
        icon: Users,
        colorClass: "text-zinc-300",
      },
    ],
  },
];

export const mobileNavItems: WorkspaceNavItem[] = [
  workspaceNavSections[0].items[0],
  workspaceNavSections[0].items[2],
  workspaceNavSections[0].items[4],
  workspaceNavSections[1].items[2],
];

const flattenedWorkspaceNavItems = workspaceNavSections.flatMap((section) => section.items);

const isPathMatch = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export function isWorkspaceRoute(pathname: string) {
  return workspaceRouteMatches.some((route) => isPathMatch(pathname, route.href));
}

export function isWorkspaceRouteActive(pathname: string, href: string) {
  return isPathMatch(pathname, href);
}

export function getWorkspaceRouteMeta(pathname: string) {
  const exactRoute = [...workspaceRouteMatches]
    .sort((a, b) => b.href.length - a.href.length)
    .find((route) => isPathMatch(pathname, route.href));

  if (exactRoute) return exactRoute;

  return {
    href: "/dashboard",
    label: "StudentHub",
    description: "Stay on top of coursework, study plans, and focus sessions.",
  };
}

export function getActiveWorkspaceNavItem(pathname: string) {
  return [...flattenedWorkspaceNavItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => isPathMatch(pathname, item.href));
}
