"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Calendar, FileText, BookOpen, LayoutDashboard, PenTool, Timer } from "lucide-react";
import { motion } from "framer-motion";

const routes = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard", color: "text-amber-300" },
  { label: "Subjects", icon: BookOpen, href: "/subjects", color: "text-teal-300" },
  { label: "Assignments", icon: FileText, href: "/assignments", color: "text-rose-300" },
  { label: "Exams", icon: Calendar, href: "/exams", color: "text-orange-300" },
  { label: "Notes", icon: PenTool, href: "/notes", color: "text-emerald-300" },
  { label: "Pomodoro", icon: Timer, href: "/pomodoro", color: "text-cyan-300" },
];

export const Sidebar = () => {
  const pathname = usePathname();
  const isRouteActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex h-full flex-col space-y-4 border-r border-sidebar-border/80 bg-gradient-to-b from-[oklch(0.28_0.02_35)] via-[oklch(0.24_0.02_35)] to-[oklch(0.2_0.015_35)] py-4 text-sidebar-foreground">
      <div className="flex-1 px-3 py-2">
        <Link href="/dashboard" className="flex items-center pl-3 mb-14">
          <motion.h1
            className="text-2xl font-bold tracking-tight"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            StudentHub
          </motion.h1>
        </Link>
        <div className="space-y-1.5">
          {routes.map((route) => (
            <motion.div
              key={route.href}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <Link
                href={route.href}
                className={cn(
                  "group relative flex w-full cursor-pointer justify-start rounded-lg p-3 text-sm font-medium transition",
                  isRouteActive(route.href)
                    ? "text-white"
                    : "text-zinc-300/80 hover:bg-sidebar-accent/70 hover:text-white"
                )}
              >
                {isRouteActive(route.href) && (
                  <motion.span
                    layoutId="active-nav"
                    className="absolute inset-0 rounded-lg bg-primary/25 ring-1 ring-primary/35"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <div className="relative flex flex-1 items-center">
                  <route.icon className={cn("mr-3 h-5 w-5", route.color)} />
                  {route.label}
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};
