import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

interface UseHashScrollOnLoadOptions {
  enabled?: boolean;
  ready?: boolean;
  maxLookupAttempts?: number;
}

/**
 * Fallback hash scrolling for async-rendered content.
 * Waits for target + layout stabilization, then performs one smooth scroll (no snap-back).
 */
export function useHashScrollOnLoad({
  enabled = true,
  ready = true,
  maxLookupAttempts = 20,
}: UseHashScrollOnLoadOptions = {}): void {
  const location = useLocation();
  const handledHashRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !ready) return;
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const rawHash = location.hash ? decodeURIComponent(location.hash.slice(1)).trim() : "";
    if (!rawHash) return;

    const hashKey = `${location.pathname}#${rawHash}`;
    if (handledHashRef.current === hashKey) return;

    let cancelled = false;
    let lookupAttempt = 0;
    let lookupTimeoutId: number | null = null;
    let stabilizeRafId: number | null = null;

    const clearTimers = () => {
      if (lookupTimeoutId !== null) window.clearTimeout(lookupTimeoutId);
      if (stabilizeRafId !== null) window.cancelAnimationFrame(stabilizeRafId);
      lookupTimeoutId = null;
      stabilizeRafId = null;
    };

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scrollBehavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";

    const scrollToTarget = (element: HTMLElement) => {
      element.scrollIntoView({
        behavior: scrollBehavior,
        block: "start",
        inline: "nearest",
      });
      handledHashRef.current = hashKey;
    };

    /**
     * Wait until the heading's vertical position stops jumping (late markdown / fonts),
     * then scroll once. Avoids a second instant scroll (previous "verify" step), which felt jerky.
     */
    const scrollOnceStable = (element: HTMLElement) => {
      let frameCount = 0;
      let stableFrames = 0;
      let previousTop: number | null = null;
      const maxFrames = reducedMotion ? 8 : 18;
      const stableNeeded = reducedMotion ? 1 : 2;
      const epsilon = 1;

      const tick = () => {
        if (cancelled) return;
        frameCount += 1;
        const top = element.getBoundingClientRect().top;
        if (previousTop !== null && Math.abs(top - previousTop) < epsilon) {
          stableFrames += 1;
        } else {
          stableFrames = 0;
        }
        previousTop = top;

        if (stableFrames >= stableNeeded || frameCount >= maxFrames) {
          stabilizeRafId = null;
          // Let the browser commit layout before starting smooth scroll (fewer mid-animation jumps).
          window.requestAnimationFrame(() => {
            if (cancelled) return;
            window.requestAnimationFrame(() => {
              if (cancelled) return;
              scrollToTarget(element);
            });
          });
          return;
        }

        stabilizeRafId = window.requestAnimationFrame(tick);
      };

      stabilizeRafId = window.requestAnimationFrame(tick);
    };

    const tryResolveAndScroll = () => {
      if (cancelled) return;

      const element = document.getElementById(rawHash);
      if (element instanceof HTMLElement) {
        scrollOnceStable(element);
        return;
      }

      lookupAttempt += 1;
      if (lookupAttempt >= maxLookupAttempts) return;
      lookupTimeoutId = window.setTimeout(tryResolveAndScroll, 120);
    };

    tryResolveAndScroll();

    return () => {
      cancelled = true;
      clearTimers();
    };
  }, [enabled, ready, maxLookupAttempts, location.hash, location.pathname]);
}
