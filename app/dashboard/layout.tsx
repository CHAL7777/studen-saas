import { Sidebar } from "@/components/sidebar";
import { UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "@/components/theme-toggle";
import { SearchCommand } from "@/components/search-command";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative h-full">
      <div className="fixed inset-y-0 z-[80] hidden h-full border-r border-border/70 md:flex md:w-72 md:flex-col">
        <Sidebar />
      </div>
      <main className="min-h-screen md:pl-72">
        <div className="sticky top-0 z-50 flex items-center justify-between gap-2 border-b border-border/70 bg-background/65 px-3 py-3 shadow-sm backdrop-blur-xl sm:gap-3 sm:px-4 sm:py-4">
          <div className="hidden md:block">
            <SearchCommand />
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
        <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
