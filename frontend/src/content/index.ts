/**
 * Content Management System - Main Export (Standalone Version)
 */

// Loader
export { contentLoader, ContentLoader, ContentLoadError } from "./loader";
export type { ContentType, ContentLoaderConfig } from "./loader";
export type { Question, QuestionOption, QuestionType } from "@/features/quizzes/quiz-types";

// Schemas
export type { BaseContent, Guide, Quiz, Training } from "./schemas/content.schema";

export {
  REQUIRED_FIELDS,
  VALID_STATUSES,
  VALID_QUIZ_DIFFICULTIES,
  VALID_QUIZ_STATUSES,
} from "./schemas/content.schema";

// Utilities

// Hooks
export { useContent, useGuides, useTrainings, useTrainingContent, useGuideContent } from "./hooks";

// Image loading hooks
export { useImage, useDatasetPath, useImageLoader, usePreloadImages } from "./hooks";

// Markdown utilities
export {
  getMarkdownContent,
  parseMarkdownSections,
  markdownToHtml,
  getAvailableGuides,
  preloadGuides,
  clearMarkdownCache,
} from "./utils/markdown-loader";

// Performance utilities
export {
  LRUCache,
  IndexedDBCache,
  parseCSVChunked,
  paginate,
  createPaginatedAccessor,
  getVirtualListItems,
  batchProcess,
  createDebouncedSearch,
} from "./utils/performance";
