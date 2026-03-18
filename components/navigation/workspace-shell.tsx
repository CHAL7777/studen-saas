"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { BrainCircuit } from "lucide-react";
import { usePathname } from "next/navigation";
import { MobileNav } from "@/components/navigation/mobile-nav";
import { SearchCommand } from "@/components/search-command";
import { Sidebar } from "@/components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getWorkspaceRouteMeta, isWorkspaceRoute } from "@/lib/navigation";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (!pathname || !isWorkspaceRoute(pathname)) {
    return <>{children}</>;
  }

  const routeMeta = getWorkspaceRouteMeta(pathname);

  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 z-0 opacity-70">
        <div className="absolute left-[14%] top-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-[10%] top-16 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:flex">
        <Sidebar />
      </aside>

      <main className="relative z-10 min-h-screen pb-24 lg:pl-72 lg:pb-8">
        <header className="sticky top-0 z-40 border-b border-border/70 bg-background/64 shadow-[0_24px_50px_-40px_rgba(15,23,42,0.85)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-4 sm:py-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/dashboard" className="flex items-center gap-3 lg:hidden">
                <div className="rounded-2xl bg-primary/90 p-2 shadow-md shadow-primary/25">
                  <BrainCircuit className="h-4 w-4 text-primary-foreground" />
                </div>
              </Link>
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-semibold sm:text-base">{routeMeta.label}</p>
                <p className="hidden max-w-[40rem] truncate text-xs text-muted-foreground sm:block">{routeMeta.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <SearchCommand variant="icon" className="sm:hidden" />
              <SearchCommand className="hidden sm:flex" />
              <ThemeToggle />
              <SignedIn>
                <UserButton afterSignOutUrl="/" />
              </SignedIn>
              <SignedOut>
                <Button asChild variant="outline" size="sm" className="rounded-full">
                  <Link href="/sign-in">Sign In</Link>
                </Button>
              </SignedOut>
            </div>
          </div>
        </header>

        <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">{children}</div>
      </main>

      <MobileNav />
    </div>
  );
}
