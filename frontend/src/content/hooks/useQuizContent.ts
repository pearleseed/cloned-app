/**
 * Hook for loading quiz question markdown content
 *
 * Supports:
 * - Bundled markdown files (default)
 * - External files via setMarkdownBasePath() for Windows/Unix paths
 */

import { useState, useEffect, useCallback } from "react";
import { loadMarkdownContentAsync } from "../utils/markdown-loader";
import {
  parseQuestionMarkdown,
  getValidQuestions,
  type QuestionValidationError,
} from "../utils/question-parser";
import type { Question } from "@/features/quizzes/quiz-types";

export interface UseQuizContentResult {
  /** Raw markdown content */
  rawContent: string | null;
  /** Parsed questions from the markdown */
  questions: Question[];
  /** Loading state */
  isLoading: boolean;
  /** Error if content couldn't be loaded */
  error: string | null;
  /** Non-fatal parse diagnostics for malformed blocks */
  parseErrors: QuestionValidationError[];
  /** Whether parsing was blocked by strict mode */
  blockedByStrictMode: boolean;
  /** Reload the content */
  reload: () => void;
}

/**
 * Hook to load and parse quiz question markdown content
 *
 * Usage:
 * ```tsx
 * // Default: loads from bundled files
 * const { questions, isLoading } = useQuizContent("quizzes/doax-basics.md");
 * ```
 *
 * @param questionsRef - The questions_ref path (e.g., "quizzes/doax-basics.md")
 * @returns Object with content, questions, loading state, and error
 */
export function useQuizContent(questionsRef: string | undefined): UseQuizContentResult {
  const [rawContent, setRawContent] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [parseErrors, setParseErrors] = useState<QuestionValidationError[]>([]);
  const [blockedByStrictMode, setBlockedByStrictMode] = useState(false);
  const strictMode = import.meta.env.VITE_QUIZ_PARSER_STRICT === "true";

  const loadContent = useCallback(async () => {
    if (!questionsRef) {
      setRawContent(null);
      setQuestions([]);
      setIsLoading(false);
      setError("No questions reference provided");
      setParseErrors([]);
      setBlockedByStrictMode(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setParseErrors([]);
    setBlockedByStrictMode(false);

    try {
      // Always use async loading (supports lazy bundled and external)
      const content = await loadMarkdownContentAsync(questionsRef);

      if (content) {
        setRawContent(content);
        const result = parseQuestionMarkdown(content, { strict: strictMode });
        setParseErrors(result.errors);
        setBlockedByStrictMode(strictMode && result.errors.length > 0);
        setQuestions(getValidQuestions(result));
        setError(strictMode && result.errors.length > 0 ? "Quiz content validation failed" : null);
      } else {
        setRawContent(null);
        setQuestions([]);
        setError(`Quiz content not found: ${questionsRef}`);
        setParseErrors([]);
        setBlockedByStrictMode(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load quiz content");
      setRawContent(null);
      setQuestions([]);
      setParseErrors([]);
      setBlockedByStrictMode(false);
    } finally {
      setIsLoading(false);
    }
  }, [questionsRef, strictMode]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  return {
    rawContent,
    questions,
    isLoading,
    error,
    parseErrors,
    blockedByStrictMode,
    reload: loadContent,
  };
}
