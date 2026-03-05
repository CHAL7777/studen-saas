"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Card as ShadCard } from "@/components/ui/card";

interface FlashcardProps {
  front: string;
  back: string;
}

export function Flashcard({ front, back }: FlashcardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div 
      className="group perspective-1000 w-full h-64 cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div className={cn(
        "relative w-full h-full transition-all duration-500 preserve-3d",
        isFlipped && "rotate-y-180"
      )}>
        {/* Front Side */}
        <ShadCard className="absolute inset-0 backface-hidden flex items-center justify-center p-6 text-center shadow-lg border-2">
          <p className="text-xl font-medium">{front}</p>
          <span className="absolute bottom-4 text-xs text-muted-foreground">Click to flip</span>
        </ShadCard>

        {/* Back Side */}
        <ShadCard className="absolute inset-0 backface-hidden rotate-y-180 flex items-center justify-center border-2 bg-gradient-to-br from-accent/25 via-card to-primary/10 p-6 text-center shadow-lg">
          <p className="text-xl">{back}</p>
        </ShadCard>
      </div>
    </div>
  );
}
