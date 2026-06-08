import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface ReadingProgressProps {
  className?: string;
  colorClass?: string;
}

export function ReadingProgress({ className, colorClass = "bg-primary" }: ReadingProgressProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const calculateProgress = () => {
      // Calculate total scrollable height
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;

      if (scrollHeight > 0) {
        // Calculate percentage (0 to 100)
        const currentProgress = (window.scrollY / scrollHeight) * 100;
        setProgress(Math.min(100, Math.max(0, currentProgress)));
      } else {
        setProgress(0);
      }
    };

    // Calculate initial progress
    calculateProgress();

    // Setup listeners
    window.addEventListener("scroll", calculateProgress, { passive: true });
    window.addEventListener("resize", calculateProgress, { passive: true });

    return () => {
      window.removeEventListener("scroll", calculateProgress);
      window.removeEventListener("resize", calculateProgress);
    };
  }, []);

  // Don't render if progress is 0 to avoid a tiny blip at the very top,
  // or render it with width: 0%
  if (progress === 0 && window.scrollY === 0) {
    return null;
  }

  return (
    <div
      className={cn("fixed top-0 left-0 w-full h-[3px] z-50 pointer-events-none", className)}
      aria-hidden="true"
    >
      <div
        className={cn("h-full transition-all duration-150 ease-out", colorClass)}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
