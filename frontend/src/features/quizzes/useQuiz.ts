import { useState, useEffect, useCallback, useRef } from "react";
import type { Quiz, Question } from "./quiz-types";
import { getQuizByKeyAsync, loadQuestionsWithDiagnostics } from "./quiz.service";

export interface UseQuizOptions {
  enabled?: boolean;
  onError?: (error: Error) => void;
}

export interface UseQuizResult {
  quiz: Quiz | null;
  questions: Question[];
  isLoading: boolean;
  error: Error | null;
  parseWarnings: string[];
  blockedByStrictMode: boolean;
  refetch: () => Promise<void>;
}

export function useQuiz(
  uniqueKey: string | undefined,
  options: UseQuizOptions = {},
): UseQuizResult {
  const { enabled = true, onError } = options;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(enabled && !!uniqueKey);
  const [error, setError] = useState<Error | null>(null);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [blockedByStrictMode, setBlockedByStrictMode] = useState<boolean>(false);

  const isMountedRef = useRef<boolean>(true);

  const loadData = useCallback(async () => {
    if (!enabled || !uniqueKey) {
      setQuiz(null);
      setQuestions([]);
      setParseWarnings([]);
      setBlockedByStrictMode(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setParseWarnings([]);
    setBlockedByStrictMode(false);

    try {
      const quizData = await getQuizByKeyAsync(uniqueKey);

      if (!quizData) {
        throw new Error(`Quiz not found: ${uniqueKey}`);
      }

      const questionResult = await loadQuestionsWithDiagnostics(quizData.questions_ref);
      const warningMessages = questionResult.errors.map(
        (entry) => `Q${entry.questionIndex} [${entry.field}] ${entry.message}`,
      );

      if (questionResult.blockedByStrictMode) {
        const preview = warningMessages.slice(0, 3).join(" | ");
        const suffix = warningMessages.length > 3 ? ` | +${warningMessages.length - 3} more` : "";
        throw new Error(`Quiz content failed validation in strict mode: ${preview}${suffix}`);
      }

      if (isMountedRef.current) {
        setQuiz(quizData);
        setQuestions(questionResult.questions);
        setParseWarnings(warningMessages);
        setBlockedByStrictMode(questionResult.blockedByStrictMode);
        setIsLoading(false);
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      if (isMountedRef.current) {
        setError(error);
        setQuiz(null);
        setQuestions([]);
        setParseWarnings([]);
        setBlockedByStrictMode(false);
        setIsLoading(false);

        if (onError) {
          onError(error);
        }
      }
    }
  }, [enabled, uniqueKey, onError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refetch = useCallback(async () => {
    await loadData();
  }, [loadData]);

  return {
    quiz,
    questions,
    isLoading,
    error,
    parseWarnings,
    blockedByStrictMode,
    refetch,
  };
}
