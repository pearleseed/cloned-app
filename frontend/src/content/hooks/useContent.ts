/**
 * useContent Hook
 * TanStack Query-based hook for loading content types
 * Provides caching, deduplication, and background refetching
 */

import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";
import { ContentLoader, ContentType } from "../loader";

export interface UseContentOptions {
  enabled?: boolean;
}

export interface UseContentResult<T> {
  data: T[] | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

// Content loader instance
const loader = ContentLoader.getInstance();

// Query function factory - loads only the requested content type (no over-initialization)
const createQueryFn =
  <T>(loadFn: () => Promise<T[]>) =>
  async (): Promise<T[]> =>
    loadFn();

// Content type to query key and loader mapping
const contentConfig: Record<
  ContentType,
  { queryKey: readonly unknown[]; loadFn: () => Promise<unknown[]> }
> = {
  guides: {
    queryKey: queryKeys.content.guides(),
    loadFn: () => loader.loadGuides(),
  },
  quizzes: {
    queryKey: queryKeys.content.quizzes(),
    loadFn: () => loader.loadQuizzes(),
  },
  trainings: {
    queryKey: queryKeys.content.trainings(),
    loadFn: () => loader.loadTrainings(),
  },
};

/**
 * Generic hook for loading content by type using TanStack Query
 */
export function useContent<T>(
  contentType: ContentType,
  options: UseContentOptions = {},
): UseContentResult<T> {
  const { enabled = true } = options;
  const config = contentConfig[contentType];

  const query = useQuery({
    queryKey: config.queryKey,
    queryFn: createQueryFn(config.loadFn),
    enabled,
  });

  return {
    data: query.data as T[] | undefined,
    isLoading: query.isLoading,
    error: query.error,
    refetch: async () => {
      await query.refetch();
    },
  };
}
