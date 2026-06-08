/**
 * Entity-specific hooks built on useContent and markdown loaders.
 */

import { useContent, UseContentOptions, UseContentResult } from "./useContent";
import { useMarkdownContent } from "./useMarkdownContent";
import type { MarkdownSection } from "../utils/markdown-loader";
import type { Guide, Training } from "../schemas/content.schema";

export function useGuides(options?: UseContentOptions): UseContentResult<Guide> {
  return useContent<Guide>("guides", options);
}

export function useTrainings(options?: UseContentOptions): UseContentResult<Training> {
  return useContent<Training>("trainings", options);
}

export function useTrainingContent(contentRef: string | undefined) {
  return useMarkdownContent(contentRef, { computeHtml: false });
}

export interface UseGuideContentResult {
  rawContent: string | null;
  sections: MarkdownSection[];
  htmlContent: string | null;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

export function useGuideContent(contentRef: string | undefined): UseGuideContentResult {
  return useMarkdownContent(contentRef, { computeHtml: false });
}
