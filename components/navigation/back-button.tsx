"use client";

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

  const onBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    router.push(fallbackHref);
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={onBack} className={cn("w-fit", className)}>
      <ArrowLeft className="h-4 w-4" />
      {label}
    </Button>
  );
}
