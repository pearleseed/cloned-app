import { useEffect, useCallback } from "react";

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  action: () => void;
  preventDefault?: boolean;
  ignoreInputs?: boolean;
}

function isInputElement(element: Element | null): boolean {
  if (!element) return false;

  const tagName = element.tagName.toLowerCase();
  const isInput = tagName === "input" || tagName === "textarea" || tagName === "select";
  const isContentEditable = element.getAttribute("contenteditable") === "true";

  return isInput || isContentEditable;
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]): void {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const activeElement = document.activeElement;
      const isInInput = isInputElement(activeElement);

      for (const shortcut of shortcuts) {
        const {
          key,
          ctrlKey = false,
          metaKey = false,
          shiftKey = false,
          action,
          preventDefault = true,
          ignoreInputs,
        } = shortcut;

        // Check if the key matches (case-insensitive for letter keys)
        const keyMatches = event.key.toLowerCase() === key.toLowerCase();
        if (!keyMatches) continue;

        // Check modifier keys
        // For cross-platform support: if both metaKey and ctrlKey are specified,
        // accept either one (Cmd on macOS, Ctrl on Windows/Linux)
        const needsModifier = ctrlKey || metaKey;
        const hasModifier = event.metaKey || event.ctrlKey;

        if (needsModifier && !hasModifier) continue;
        if (!needsModifier && hasModifier) continue;

        // Check shift key
        if (shiftKey !== event.shiftKey) continue;

        // Determine if we should ignore inputs for this shortcut
        // Escape key always works, even in inputs (unless explicitly set to true)
        const isEscapeKey = key.toLowerCase() === "escape";
        const shouldIgnoreInputs = ignoreInputs ?? !isEscapeKey;

        // Skip if we're in an input and should ignore inputs
        if (isInInput && shouldIgnoreInputs) continue;

        // Execute the action
        if (preventDefault) {
          event.preventDefault();
        }

        try {
          action();
        } catch (error) {
          // Log error but don't break the app
          console.error("Keyboard shortcut action failed:", error);
        }

        // Only handle one shortcut per keypress
        break;
      }
    },
    [shortcuts],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);
}

export default useKeyboardShortcuts;
