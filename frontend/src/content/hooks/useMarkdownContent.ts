/**
 * Hook for loading markdown content via TanStack Query
 * Provides shared cache, stale-while-revalidate, and consistent loading state
 */

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";
import {
  loadMarkdownContentAsync,
  parseMarkdownSections,
  markdownToHtml,
  type MarkdownSection,
} from "../utils/markdown-loader";

export interface UseMarkdownContentResult {
  rawContent: string | null;
  sections: MarkdownSection[];
  htmlContent: string | null;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

export interface UseMarkdownContentOptions {
  /** Compute HTML (can be skipped if not needed for performance) */
  computeHtml?: boolean;
}

async function fetchMarkdown(
  contentRef: string,
  computeHtml: boolean,
): Promise<{
  rawContent: string | null;
  sections: MarkdownSection[];
  htmlContent: string | null;
}> {
  const content = await loadMarkdownContentAsync(contentRef);
  if (!content) {
    return { rawContent: null, sections: [], htmlContent: null };
  }
  const sections = parseMarkdownSections(content);
  const htmlContent = computeHtml ? markdownToHtml(content) : null;
  return { rawContent: content, sections, htmlContent };
}

/**
 * Load and parse markdown content using TanStack Query
 * Shares cache across components and supports optional htmlContent computation
 */
export function useMarkdownContent(
  contentRef: string | undefined,
  options: UseMarkdownContentOptions = {},
): UseMarkdownContentResult {
  const { computeHtml = true } = options;

  const query = useQuery({
    queryKey: contentRef ? queryKeys.markdown(contentRef) : ["markdown", "disabled"],
    queryFn: () =>
      contentRef
        ? fetchMarkdown(contentRef, computeHtml)
        : Promise.resolve({
            rawContent: null as string | null,
            sections: [] as MarkdownSection[],
            htmlContent: null as string | null,
          }),
    enabled: !!contentRef,
  });

  const data = query.data;
  const rawContent = data?.rawContent ?? null;
  const sections = data?.sections ?? [];
  const htmlContent = data?.htmlContent ?? null;
  const errorMessage =
    query.error instanceof Error ? query.error.message : query.error ? String(query.error) : null;
  const notFoundError =
    data && !data.rawContent && contentRef ? `Guide content not found: ${contentRef}` : null;
  const noRefError = !contentRef ? "No content reference provided" : null;
  const error = errorMessage || notFoundError || noRefError;

  return {
    rawContent,
    sections,
    htmlContent,
    isLoading: query.isLoading,
    error,
    reload: () => void query.refetch(),
  };
}
