import { contentLoader } from "@/content/loader";
import type { Guide, Quiz, Training } from "@/content/schemas/content.schema";
import type { LocalizedString, LanguageCode } from "@/lib/localization";

export interface SearchResult {
  type: "guide" | "quiz" | "training";
  id: number;
  unique_key: string;
  title: string;
  subtitle?: string;
  image: string;
  url: string;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "destructive" | "outline" | "ssr" | "sr" | "r";
}

export interface SearchResults {
  guides: SearchResult[];
  quizzes: SearchResult[];
  trainings: SearchResult[];
  total: number;
}

export interface SearchOptions {
  maxPerType?: number;
  language?: LanguageCode;
}

const DEFAULT_MAX_PER_TYPE = 5;
const DEFAULT_LANGUAGE: LanguageCode = "en";

function getLocalizedValue(localized: LocalizedString | undefined, language: LanguageCode): string {
  if (!localized) return "";
  return localized[language] || localized.en || localized.jp || "";
}

function matchesQuery(value: string | undefined, query: string): boolean {
  if (!value) return false;
  return value.toLowerCase().includes(query.toLowerCase());
}

function matchesUniqueKey(uniqueKey: string | undefined, query: string): boolean {
  if (!uniqueKey) return false;
  return uniqueKey.toLowerCase().includes(query.toLowerCase());
}

function matchesLocalizedQuery(
  localized: LocalizedString | undefined,
  query: string,
  language: LanguageCode,
): boolean {
  if (!localized) return false;
  const value = getLocalizedValue(localized, language);
  return matchesQuery(value, query);
}

export function matchesGuide(g: Guide, query: string, language: LanguageCode): boolean {
  return (
    matchesLocalizedQuery(g.localizedTitle, query, language) ||
    matchesUniqueKey(g.unique_key, query) ||
    matchesLocalizedQuery(g.localizedSummary, query, language)
  );
}

export function matchesQuiz(q: Quiz, query: string, language: LanguageCode): boolean {
  return (
    matchesLocalizedQuery(q.name, query, language) ||
    matchesUniqueKey(q.unique_key, query) ||
    matchesLocalizedQuery(q.description, query, language)
  );
}

export function matchesTraining(t: Training, query: string, language: LanguageCode): boolean {
  return (
    matchesLocalizedQuery(t.localizedTitle, query, language) ||
    matchesUniqueKey(t.unique_key, query) ||
    matchesLocalizedQuery(t.localizedSummary, query, language)
  );
}

export class SearchService {
  private static instance: SearchService;

  private constructor() {}

  static getInstance(): SearchService {
    if (!SearchService.instance) {
      SearchService.instance = new SearchService();
    }
    return SearchService.instance;
  }

  async searchAsync(query: string, options: SearchOptions = {}): Promise<SearchResults> {
    const language = options.language || DEFAULT_LANGUAGE;
    const maxPerType = options.maxPerType || DEFAULT_MAX_PER_TYPE;

    if (!query || query.trim().length < 2) {
      return { guides: [], quizzes: [], trainings: [], total: 0 };
    }

    const trimmedQuery = query.trim();

    // Load data in parallel
    const [guides, quizzes, trainings] = await Promise.all([
      contentLoader.loadGuides(),
      contentLoader.loadQuizzes(),
      contentLoader.loadTrainings(),
    ]);

    const matchingGuides = guides
      .filter((g) => matchesGuide(g, trimmedQuery, language))
      .slice(0, maxPerType)
      .map((g) => ({
        type: "guide" as const,
        id: g.id,
        unique_key: g.unique_key,
        title: getLocalizedValue(g.localizedTitle, language) || g.title,
        subtitle: g.read_time,
        image: g.image,
        url: `/guides/${g.unique_key}`,
      }));

    const matchingQuizzes = quizzes
      .filter((q) => matchesQuiz(q, trimmedQuery, language))
      .slice(0, maxPerType)
      .map((q) => ({
        type: "quiz" as const,
        id: q.id,
        unique_key: q.unique_key,
        title: getLocalizedValue(q.name, language),
        subtitle: `${q.question_count} questions`,
        image: q.image,
        url: `/quizzes/${q.unique_key}`,
      }));

    const matchingTrainings = trainings
      .filter((t) => matchesTraining(t, trimmedQuery, language))
      .slice(0, maxPerType)
      .map((t) => ({
        type: "training" as const,
        id: t.id,
        unique_key: t.unique_key,
        title: getLocalizedValue(t.localizedTitle, language),
        subtitle: `Day ${t.day}`,
        image: t.image,
        url: `/trainings/${t.unique_key}`,
      }));

    return {
      guides: matchingGuides,
      quizzes: matchingQuizzes,
      trainings: matchingTrainings,
      total: matchingGuides.length + matchingQuizzes.length + matchingTrainings.length,
    };
  }
}

export const searchService = SearchService.getInstance();
