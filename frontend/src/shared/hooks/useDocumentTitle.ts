/**
 * useDocumentTitle Hook
 * Manages dynamic document title updates
 */

import { useEffect, useRef } from "react";

export const DEFAULT_SUFFIX = "Academy Wiki";
export const DEFAULT_TITLE = "Academy Wiki - Universal Game Guide";

export function formatTitle(title: string, suffix: string): string {
  if (!title || title.trim() === "") {
    return DEFAULT_TITLE;
  }
  return `${title.trim()} | ${suffix}`;
}

/**
 * Hook for managing dynamic document titles
 *
 * @param title - The page-specific title to display
 * @param suffix - Optional suffix to append (default: "Academy Wiki")
 * @param restoreOnUnmount - Whether to restore the original title on unmount (default: false)
 *
 * @example
 * ```tsx
 * // Basic usage - sets title to "Guides | Academy Wiki"
 * useDocumentTitle('Guides');
 *
 * // With custom suffix - sets title to "Beginner's Guide | My Wiki"
 * useDocumentTitle("Beginner's Guide", 'My Wiki');
 *
 * // Restore original title when component unmounts
 * useDocumentTitle('Quizzes', undefined, true);
 * ```
 */
export function useDocumentTitle(
  title: string,
  suffix: string = DEFAULT_SUFFIX,
  restoreOnUnmount: boolean = false,
): void {
  const originalTitleRef = useRef<string | null>(null);

  useEffect(() => {
    // Store original title on first mount if we need to restore it
    if (restoreOnUnmount && originalTitleRef.current === null) {
      originalTitleRef.current = document.title;
    }

    // Update document title immediately (Requirement 5.3)
    document.title = formatTitle(title, suffix);

    // Cleanup: restore original title on unmount if requested
    return () => {
      if (restoreOnUnmount && originalTitleRef.current !== null) {
        document.title = originalTitleRef.current;
      }
    };
  }, [title, suffix, restoreOnUnmount]);
}

export default useDocumentTitle;
