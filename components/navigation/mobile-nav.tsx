"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SearchCommand } from "@/components/search-command";
import { mobileNavItems, isWorkspaceRoute, isWorkspaceRouteActive } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();

  if (!pathname || !isWorkspaceRoute(pathname)) {
    return null;
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-2 pb-2 lg:hidden">
      <div className="surface-panel mx-auto flex max-w-xl items-center justify-between gap-1 rounded-[1.75rem] px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 shadow-[0_28px_60px_-34px_rgba(15,23,42,0.9)]">
        {mobileNavItems.map((item) => {
          const isActive = isWorkspaceRouteActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2.5 text-[11px] font-semibold transition",
                isActive ? "bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive ? "text-primary" : item.colorClass)} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <SearchCommand variant="dock" className="max-w-none" />
      </div>
    </nav>
  );
}
