import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { WorkspaceShell } from "@/components/navigation/workspace-shell";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "StudentHub | AI Study Workspace",
    template: "%s | StudentHub",
  },
  description: "StudentHub helps students manage subjects, deadlines, notes, analytics, AI support, and focus sessions in one workspace.",
  keywords: [
    "student productivity",
    "study planner",
    "assignment tracker",
    "pomodoro",
    "student saas",
    "ai study assistant",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning className="dark">
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}
        >
          <script
            dangerouslySetInnerHTML={{
              __html: `
                (() => {
                  try {
                    const key = "studenthub-theme";
                    const savedTheme = localStorage.getItem(key);
                    const theme = savedTheme === "light" ? "light" : "dark";
                    const root = document.documentElement;
                    root.classList.remove("light", "dark");
                    root.classList.add(theme);
                    root.style.colorScheme = theme;
                  } catch {}
                })();
              `,
            }}
          />
          <WorkspaceShell>{children}</WorkspaceShell>
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
