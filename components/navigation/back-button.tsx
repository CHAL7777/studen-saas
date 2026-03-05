"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type BackButtonProps = {
  fallbackHref?: string;
  label?: string;
  className?: string;
};

export function BackButton({
  fallbackHref = "/dashboard",
  label = "Back",
  className,
}: BackButtonProps) {
  const router = useRouter();

  useEffect(() => {
    router.prefetch(fallbackHref);
  }, [fallbackHref, router]);

  const shouldUseHistoryBack = () => {
    if (typeof window === "undefined") return false;
    if (window.history.length <= 1) return false;

    const referrer = document.referrer;
    if (!referrer) return true;

    try {
      const referrerUrl = new URL(referrer);
      const currentUrl = new URL(window.location.href);

      // Avoid sending users outside the app when referrer is external.
      if (referrerUrl.origin !== currentUrl.origin) return false;

      const referrerPath = `${referrerUrl.pathname}${referrerUrl.search}${referrerUrl.hash}`;
      const currentPath = `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`;
      if (referrerPath === currentPath) return false;
    } catch {
      return true;
    }

    return true;
  };

  const onBack = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!shouldUseHistoryBack()) return;
    event.preventDefault();
    router.back();
  };

  return (
    <Button asChild type="button" variant="outline" size="sm" className={cn("group w-fit gap-2 px-3", className)}>
      <Link href={fallbackHref} onClick={onBack} aria-label={label}>
        <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
        <span>{label}</span>
      </Link>
    </Button>
  );
}
