/**
 * Search Index Service
 * High-performance search using FlexSearch with pre-built indexes
 * Optimized for datasets with 10,000+ items
 */

import FlexSearch from "flexsearch";
import { contentLoader } from "@/content/loader";
import type { Guide, Quiz, Training } from "@/content/schemas/content.schema";
import type { LanguageCode } from "@/lib/localization";
import {
  matchesGuide,
  matchesQuiz,
  matchesTraining,
  type SearchResult,
  type SearchResults,
} from "./search.service";

// Type definitions for FlexSearch
type DocumentIndex = any;

// Type definitions for FlexSearch results
interface FlexSearchResult {
  id: number;
  doc: unknown;
}

interface FlexSearchFieldResult {
  field: string;
  result: FlexSearchResult[];
}

export interface IndexedSearchResult {
  type: "guide" | "quiz" | "training";
  id: number;
  unique_key: string;
  title: string;
  subtitle?: string;
  image?: string;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "destructive" | "outline" | "ssr" | "sr" | "r";
  url: string;
  // Original data for additional processing
  _original: unknown;
}

export interface IndexedSearchResults {
  results: IndexedSearchResult[];
  total: number;
  hasMore: boolean;
  searchTime: number;
}

export interface SearchIndexOptions {
  limit?: number;
  offset?: number;
  types?: Array<IndexedSearchResult["type"]>;
  language?: LanguageCode;
}

const DEFAULT_LIMIT = 24;
const ALL_TYPES: Array<IndexedSearchResult["type"]> = ["guide", "quiz", "training"];

/**
 * SearchIndexService - Singleton for fast indexed search
 * Uses FlexSearch for O(1) search performance
 */
export class SearchIndexService {
  private static instance: SearchIndexService;

  // FlexSearch indexes for each content type
  private guideIndex: DocumentIndex = null;
  private quizIndex: DocumentIndex = null;
  private trainingIndex: DocumentIndex = null;

  private indexBuilt = false;
  private buildPromise: Promise<void> | null = null;

  private constructor() {}

  static getInstance(): SearchIndexService {
    if (!SearchIndexService.instance) {
      SearchIndexService.instance = new SearchIndexService();
    }
    return SearchIndexService.instance;
  }

  /**
   * Check if indexes are built
   */
  isReady(): boolean {
    return this.indexBuilt;
  }

  /**
   * Build all search indexes
   * Lazily loads content if not already loaded
   */
  async buildIndexes(): Promise<void> {
    if (this.indexBuilt) return;

    // Deduplicate concurrent build requests
    if (this.buildPromise) {
      return this.buildPromise;
    }

    this.buildPromise = this._buildIndexesInternal();
    await this.buildPromise;
    this.buildPromise = null;
  }

  private async _buildIndexesInternal(): Promise<void> {
    // Load all content types needed for search indexes
    await Promise.all([
      contentLoader.loadGuides(),
      contentLoader.loadQuizzes(),
      contentLoader.loadTrainings(),
    ]);

    // Build all indexes in parallel
    await Promise.all([this.buildGuideIndex(), this.buildQuizIndex(), this.buildTrainingIndex()]);

    this.indexBuilt = true;
  }

  /** Create a FlexSearch document index with standard config */
  private createIndex(indexFields: string[]): DocumentIndex {
    return new FlexSearch.Document({
      document: { id: "id", index: indexFields, store: true },
      tokenize: "full", // Substring matches
      cache: 50,
      resolution: 9,
    });
  }

  /** Generic asynchronous index builder to avoid blocking the main thread */
  private async buildIndexAsync<T extends { unique_key?: string }>(
    items: T[],
    indexFields: string[],
    docTransform: (item: T) => Record<string, unknown>,
    batchSize = 250,
  ): Promise<DocumentIndex> {
    const index = this.createIndex(indexFields);
    const total = items.length;
    for (let i = 0; i < total; i += batchSize) {
      const chunk = items.slice(i, i + batchSize);
      for (const item of chunk) {
        const doc = docTransform(item);
        index.add(doc);
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return index;
  }

  private async buildGuideIndex(): Promise<void> {
    this.guideIndex = await this.buildIndexAsync(
      contentLoader.getGuides(),
      ["unique_key", "title", "localizedTitle_en", "localizedTitle_jp", "summary", "search_text"],
      (g) => ({
        ...g,
        localizedTitle_en: g.localizedTitle?.en || "",
        localizedTitle_jp: g.localizedTitle?.jp || "",
        search_text: [g.localizedSummary?.en, g.localizedSummary?.jp].filter(Boolean).join(" "),
      }),
    );
  }

  private async buildQuizIndex(): Promise<void> {
    this.quizIndex = await this.buildIndexAsync(
      contentLoader.getQuizzes(),
      ["unique_key", "name_en", "name_jp", "description_en", "description_jp", "search_text"],
      (q) => ({
        ...q,
        name_en: q.name?.en || "",
        name_jp: q.name?.jp || "",
        description_en: q.description?.en || "",
        description_jp: q.description?.jp || "",
        search_text: [q.description?.en, q.description?.jp].filter(Boolean).join(" "),
      }),
    );
  }

  private async buildTrainingIndex(): Promise<void> {
    this.trainingIndex = await this.buildIndexAsync(
      contentLoader.getTrainings(),
      ["unique_key", "localizedTitle_en", "localizedTitle_jp", "search_text"],
      (t) => ({
        ...t,
        localizedTitle_en: t.localizedTitle?.en || "",
        localizedTitle_jp: t.localizedTitle?.jp || "",
        search_text: [t.localizedSummary?.en, t.localizedSummary?.jp].filter(Boolean).join(" "),
      }),
    );
  }

  /**
   * Search across all content types with pagination
   */
  search(query: string, options: SearchIndexOptions = {}): IndexedSearchResults {
    const startTime = performance.now();
    const { limit = DEFAULT_LIMIT, offset = 0, types = ALL_TYPES, language = "en" } = options;

    if (!query || !query.trim() || !this.indexBuilt) {
      return {
        results: [],
        total: 0,
        hasMore: false,
        searchTime: 0,
      };
    }

    const trimmedQuery = query.trim().toLowerCase();
    const allResults: IndexedSearchResult[] = [];
    const seenIds = new Set<string>(); // Track seen results to avoid duplicates

    // Helper to add results without duplicates
    const addResults = (results: IndexedSearchResult[]) => {
      for (const result of results) {
        const key = `${result.type}-${result.id}`;
        if (!seenIds.has(key)) {
          seenIds.add(key);
          allResults.push(result);
        }
      }
    };

    // Search each type and collect results
    if (types.includes("guide") && this.guideIndex) {
      const flexResults = this.searchIndex(this.guideIndex, trimmedQuery);
      addResults(flexResults.map((r) => this.transformGuide(r as Guide, language)));
      if (flexResults.length === 0) {
        const uniqueKeyResults = contentLoader
          .getGuides()
          .filter((g) => matchesGuide(g, trimmedQuery, language))
          .map((g) => this.transformGuide(g, language));
        addResults(uniqueKeyResults);
      }
    }

    if (types.includes("quiz") && this.quizIndex) {
      const flexResults = this.searchIndex(this.quizIndex, trimmedQuery);
      addResults(flexResults.map((r) => this.transformQuiz(r as Quiz, language)));
      if (flexResults.length === 0) {
        const uniqueKeyResults = contentLoader
          .getQuizzes()
          .filter((q) => matchesQuiz(q, trimmedQuery, language))
          .map((q) => this.transformQuiz(q, language));
        addResults(uniqueKeyResults);
      }
    }

    if (types.includes("training") && this.trainingIndex) {
      const flexResults = this.searchIndex(this.trainingIndex, trimmedQuery);
      addResults(flexResults.map((r) => this.transformTraining(r as Training, language)));
      if (flexResults.length === 0) {
        const uniqueKeyResults = contentLoader
          .getTrainings()
          .filter((t) => matchesTraining(t, trimmedQuery, language))
          .map((t) => this.transformTraining(t, language));
        addResults(uniqueKeyResults);
      }
    }

    const total = allResults.length;
    const paginatedResults = allResults.slice(offset, offset + limit);

    return {
      results: paginatedResults,
      total,
      hasMore: offset + limit < total,
      searchTime: performance.now() - startTime,
    };
  }

  /**
   * Search across all content types using FlexSearch and return grouped results compatible with SearchDropdown
   */
  searchGrouped(query: string, options: SearchIndexOptions = {}): SearchResults {
    const limit = options.limit || 5;
    const searchResults = this.search(query, { ...options, limit: limit * 3 });

    const matchingGuides: SearchResult[] = [];
    const matchingQuizzes: SearchResult[] = [];
    const matchingTrainings: SearchResult[] = [];

    for (const r of searchResults.results) {
      const transformed: SearchResult = {
        type: r.type,
        id: r.id,
        unique_key: r.unique_key,
        title: r.title,
        subtitle: r.subtitle,
        image: r.image || "/placeholder.svg",
        url: r.url,
        badge: r.badge,
        badgeVariant: r.badgeVariant,
      };

      if (r.type === "guide" && matchingGuides.length < limit) {
        matchingGuides.push(transformed);
      } else if (r.type === "quiz" && matchingQuizzes.length < limit) {
        matchingQuizzes.push(transformed);
      } else if (r.type === "training" && matchingTrainings.length < limit) {
        matchingTrainings.push(transformed);
      }
    }

    return {
      guides: matchingGuides,
      quizzes: matchingQuizzes,
      trainings: matchingTrainings,
      total: matchingGuides.length + matchingQuizzes.length + matchingTrainings.length,
    };
  }

  /**
   * Search a single index and return stored documents
   */
  private searchIndex<T>(index: DocumentIndex, query: string, limit = 200): T[] {
    if (!index) return [];

    const searchResults = index.search(query, {
      limit,
      enrich: true,
    }) as FlexSearchFieldResult[];

    // Deduplicate results by ID (same doc might match multiple fields)
    const seen = new Set<number>();
    const docs: T[] = [];

    for (const fieldResult of searchResults) {
      for (const item of fieldResult.result) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          docs.push(item.doc as T);
        }
      }
    }

    return docs;
  }

  /**
   * Get counts by type for filter chips
   */
  getTypeCounts(query: string): Record<string, number> {
    if (!query || !query.trim() || !this.indexBuilt) {
      return { all: 0, guide: 0, quiz: 0, training: 0 };
    }

    const trimmedQuery = query.trim().toLowerCase();
    const counts: Record<string, number> = { all: 0 };

    // Helper to count unique results
    const countForType = <T extends { id: number; unique_key: string }>(
      index: DocumentIndex,
      items: T[],
      matcher: (item: T, q: string, lang: LanguageCode) => boolean,
    ): number => {
      const seenIds = new Set<number>();

      if (index) {
        const flexResults = this.searchIndex(index, trimmedQuery) as Array<{ id: number }>;
        for (const r of flexResults) {
          seenIds.add(r.id);
        }
      }

      for (const item of items) {
        if (matcher(item, trimmedQuery, "en" as LanguageCode)) {
          seenIds.add(item.id);
        }
      }

      return seenIds.size;
    };

    counts.guide = countForType(this.guideIndex, contentLoader.getGuides(), matchesGuide);
    counts.quiz = countForType(this.quizIndex, contentLoader.getQuizzes(), matchesQuiz);
    counts.training = countForType(
      this.trainingIndex,
      contentLoader.getTrainings(),
      matchesTraining,
    );

    counts.all = (counts.guide || 0) + (counts.quiz || 0) + (counts.training || 0);

    return counts;
  }

  // Transform functions
  private getLocalizedValue(
    localized: { en?: string; jp?: string } | undefined,
    language: LanguageCode,
  ): string {
    if (!localized) return "";
    const langKey = language as "en" | "jp";
    return localized[langKey] || localized.en || localized.jp || "";
  }

  private transformGuide(guide: Guide, language: LanguageCode): IndexedSearchResult {
    return {
      type: "guide",
      id: guide.id,
      unique_key: guide.unique_key,
      title: this.getLocalizedValue(guide.localizedTitle, language) || guide.title,
      subtitle: `${guide.read_time}`,
      image: guide.image,
      url: `/guides/${guide.unique_key}`,
      badge: "Guide",
      badgeVariant: "outline",
      _original: guide,
    };
  }

  private transformQuiz(quiz: Quiz, language: LanguageCode): IndexedSearchResult {
    return {
      type: "quiz",
      id: quiz.id,
      unique_key: quiz.unique_key,
      title: this.getLocalizedValue(quiz.name, language),
      subtitle: `${quiz.question_count} questions`,
      image: quiz.image,
      url: `/quizzes/${quiz.unique_key}`,
      badge: quiz.difficulty,
      badgeVariant: this.getDifficultyBadgeVariant(quiz.difficulty),
      _original: quiz,
    };
  }

  private transformTraining(training: Training, language: LanguageCode): IndexedSearchResult {
    return {
      type: "training",
      id: training.id,
      unique_key: training.unique_key,
      title: this.getLocalizedValue(training.localizedTitle, language),
      subtitle: `Day ${training.day}`,
      image: training.image,
      url: `/trainings/${training.unique_key}`,
      badge: "Training",
      badgeVariant: "secondary",
      _original: training,
    };
  }

  // Badge variant mappings
  private static readonly BADGE_MAP: Record<
    string,
    "default" | "secondary" | "destructive" | "outline" | "ssr" | "sr" | "r"
  > = {
    SSR: "ssr",
    SR: "sr",
    R: "r",
    N: "outline",
    Active: "default",
    Available: "default",
    Easy: "default",
    Upcoming: "secondary",
    "Coming Soon": "secondary",
    Medium: "secondary",
    Ended: "destructive",
    Limited: "destructive",
    Hard: "destructive",
  };

  private getBadge(value: string, fallback: "outline" | "destructive" = "outline") {
    return SearchIndexService.BADGE_MAP[value] || fallback;
  }

  private getDifficultyBadgeVariant(d: string) {
    return this.getBadge(d, "destructive") as "default" | "secondary" | "destructive";
  }

  /**
   * Clear indexes and allow rebuild
   */
  clearIndexes(): void {
    this.guideIndex = null;
    this.quizIndex = null;
    this.trainingIndex = null;
    this.indexBuilt = false;
    this.buildPromise = null;
  }
}

// Export singleton
export const searchIndexService = SearchIndexService.getInstance();
