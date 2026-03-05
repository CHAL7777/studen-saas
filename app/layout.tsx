import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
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
  title: "StudentHub | Your AI Study Companion",
  description: "The all-in-one SaaS for students to manage subjects, assignments, and study sessions.",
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
          {children}
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
