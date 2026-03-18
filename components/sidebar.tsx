"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ArrowUpRight, BrainCircuit } from "lucide-react";
import { motion } from "framer-motion";
import { isWorkspaceRouteActive, workspaceNavSections } from "@/lib/navigation";

export const Sidebar = () => {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col border-r border-sidebar-border/80 bg-[linear-gradient(180deg,oklch(0.29_0.02_35),oklch(0.24_0.02_35)_42%,oklch(0.2_0.015_35))] text-sidebar-foreground">
      <div className="border-b border-sidebar-border/70 px-4 py-5">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="rounded-2xl bg-primary/90 p-2.5 shadow-[0_16px_36px_-16px] shadow-primary/40">
            <BrainCircuit className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <motion.h1
              className="font-display text-xl font-bold tracking-tight"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              StudentHub
            </motion.h1>
            <p className="text-xs uppercase tracking-[0.18em] text-zinc-400/80">Workspace Shell</p>
          </div>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-6">
          {workspaceNavSections.map((section) => (
            <div key={section.title} className="space-y-1.5">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400/75">
                {section.title}
              </p>
              {section.items.map((route) => {
                const isActive = pathname ? isWorkspaceRouteActive(pathname, route.href) : false;

                return (
                  <motion.div
                    key={route.href}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.99 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                  >
                    <Link
                      href={route.href}
                      className={cn(
                        "group relative flex w-full cursor-pointer justify-start rounded-2xl px-3 py-3 text-sm transition",
                        isActive
                          ? "text-white"
                          : "text-zinc-300/80 hover:bg-sidebar-accent/50 hover:text-white"
                      )}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="active-nav"
                          className="absolute inset-0 rounded-2xl bg-[linear-gradient(135deg,rgba(255,184,108,0.18),rgba(86,190,170,0.14))] ring-1 ring-primary/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      ) : null}
                      <div className="relative flex min-w-0 flex-1 items-start gap-3">
                        <route.icon className={cn("mt-0.5 h-5 w-5 shrink-0", route.colorClass)} />
                        <div className="min-w-0">
                          <p className="font-medium">{route.label}</p>
                          <p className="truncate text-xs text-zinc-400/90">{route.description}</p>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-sidebar-border/70 px-4 py-4">
        <div className="surface-panel rounded-[1.5rem] border-primary/15 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-white">Quick Jump</p>
              <p className="text-xs text-zinc-300/80">Use Ctrl K to move anywhere fast.</p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-primary" />
          </div>
        </div>
      </div>
    </div>
  );
};
