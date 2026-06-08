import { useState, useEffect, useCallback, useRef } from "react";
import type { Quiz, QuizFilters } from "./quiz-types";
import { loadQuizzes, filterQuizzes, searchQuizzes, getPublishedQuizzes } from "./quiz.service";

export interface UseQuizzesOptions {
  enabled?: boolean;
  publishedOnly?: boolean;
  initialFilters?: QuizFilters;
  initialSearchTerm?: string;
  onError?: (error: Error) => void;
}

export interface UseQuizzesResult {
  data: Quiz[] | undefined;
  filteredData: Quiz[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  filters: QuizFilters;
  setFilters: (filters: QuizFilters) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

export function useQuizzes(options: UseQuizzesOptions = {}): UseQuizzesResult {
  const {
    enabled = true,
    publishedOnly = true,
    initialFilters = {},
    initialSearchTerm = "",
    onError,
  } = options;

  const [data, setData] = useState<Quiz[] | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<Error | null>(null);
  const [filters, setFilters] = useState<QuizFilters>(initialFilters);
  const [searchTerm, setSearchTerm] = useState<string>(initialSearchTerm);

  const isMountedRef = useRef<boolean>(true);

  const loadData = useCallback(async () => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let quizzes = await loadQuizzes();

      if (publishedOnly) {
        quizzes = getPublishedQuizzes(quizzes);
      }

      if (isMountedRef.current) {
        setData(quizzes);
        setIsLoading(false);
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));

      if (isMountedRef.current) {
        setError(error);
        setIsLoading(false);

        if (onError) {
          onError(error);
        }
      }
    }
  }, [enabled, publishedOnly, onError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const filteredData = useCallback(() => {
    if (!data) return [];

    let result = data;

    if (filters.difficulty || filters.status) {
      result = filterQuizzes(result, filters);
    }

    if (searchTerm) {
      result = searchQuizzes(result, searchTerm);
    }

    return result;
  }, [data, filters, searchTerm]);

  const refetch = useCallback(async () => {
    await loadData();
  }, [loadData]);

  return {
    data,
    filteredData: filteredData(),
    isLoading,
    error,
    refetch,
    filters,
    setFilters,
    searchTerm,
    setSearchTerm,
  };
}
