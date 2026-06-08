import { useState, useEffect, useCallback, useRef } from "react";
import type { QuizResult } from "./quiz-types";
import {
  loadResults,
  saveResult,
  getResultsByQuiz,
  getResultsByUser,
  getBestResult,
  deleteResult,
  clearAllResults,
} from "./quiz-persistence.service";

export interface UseQuizResultsOptions {
  quizId?: string;
  userId?: string;
  enabled?: boolean;
  onError?: (error: Error) => void;
}

export interface UseQuizResultsResult {
  results: QuizResult[];
  isLoading: boolean;
  error: Error | null;
  saveQuizResult: (result: QuizResult) => void;
  removeResult: (resultId: string) => boolean;
  clearResults: () => void;
  refetch: () => void;
  getBestResultForQuiz: (quizId: string, userId: string) => QuizResult | null;
}

export function useQuizResults(options: UseQuizResultsOptions = {}): UseQuizResultsResult {
  const { quizId, userId, enabled = true, onError } = options;

  const [results, setResults] = useState<QuizResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const isMountedRef = useRef<boolean>(true);

  const loadData = useCallback(() => {
    if (!enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      let loadedResults: QuizResult[];

      if (quizId) {
        loadedResults = getResultsByQuiz(quizId);
      } else if (userId) {
        loadedResults = getResultsByUser(userId);
      } else {
        loadedResults = loadResults();
      }

      if (isMountedRef.current) {
        setResults(loadedResults);
        setIsLoading(false);
      }
    } catch (err) {
      const loadError = err instanceof Error ? err : new Error(String(err));

      if (isMountedRef.current) {
        setError(loadError);
        setIsLoading(false);

        if (onError) {
          onError(loadError);
        }
      }
    }
  }, [enabled, quizId, userId, onError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const saveQuizResult = useCallback(
    (result: QuizResult) => {
      try {
        saveResult(result);
        loadData();
      } catch (err) {
        const saveError = err instanceof Error ? err : new Error(String(err));
        setError(saveError);
        if (onError) {
          onError(saveError);
        }
      }
    },
    [loadData, onError],
  );

  const removeResult = useCallback(
    (resultId: string): boolean => {
      try {
        const success = deleteResult(resultId);
        if (success) {
          loadData();
        }
        return success;
      } catch (err) {
        const deleteError = err instanceof Error ? err : new Error(String(err));
        setError(deleteError);
        if (onError) {
          onError(deleteError);
        }
        return false;
      }
    },
    [loadData, onError],
  );

  const clearResults = useCallback(() => {
    try {
      clearAllResults();
      loadData();
    } catch (err) {
      const clearError = err instanceof Error ? err : new Error(String(err));
      setError(clearError);
      if (onError) {
        onError(clearError);
      }
    }
  }, [loadData, onError]);

  const getBestResultForQuiz = useCallback(
    (targetQuizId: string, targetUserId: string): QuizResult | null => {
      return getBestResult(targetQuizId, targetUserId);
    },
    [],
  );

  return {
    results,
    isLoading,
    error,
    saveQuizResult,
    removeResult,
    clearResults,
    refetch: loadData,
    getBestResultForQuiz,
  };
}
