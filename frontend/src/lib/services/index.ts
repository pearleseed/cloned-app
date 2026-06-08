/**
 * Services - Main Export
 */

export { searchService, SearchService } from "./search.service";
export type { SearchResult, SearchResults, SearchOptions } from "./search.service";

// Optimized search index service with FlexSearch
export { searchIndexService, SearchIndexService } from "./search-index.service";
export type {
  IndexedSearchResult,
  IndexedSearchResults,
  SearchIndexOptions,
} from "./search-index.service";

// Auth service
export { authService } from "./auth.service";
export type { User, LoginCredentials, LoginResponse, Project } from "./auth.service";

// Analytics service
export { analyticsService } from "./analytics.service";
export type { SystemSummary, ProjectSummary, UserSummary } from "./analytics.service";
