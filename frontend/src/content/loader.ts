import { LRUCache, IndexedDBCache, type CacheStats, type ChunkProgress } from "./utils/performance";
import { setExternalMarkdownContent } from "./utils/markdown-loader";
import type { Guide, Quiz, Training } from "./schemas/content.schema";
import type { LocalizedString } from "@/lib/localization";

export interface ContentLoaderConfig {
  useLRUCache?: boolean;
  cacheTTL?: number;
  maxCacheEntries?: number;
  maxCacheMemory?: number;
  useChunkedParsing?: boolean;
  chunkedParsingThreshold?: number;
  chunkSize?: number;
  debug?: boolean;
  useIndexedDB?: boolean;
  idbTTL?: number;
  onParseProgress?: (contentType: string, progress: ChunkProgress) => void;
}

const DEFAULT_CONFIG: Required<ContentLoaderConfig> = {
  useLRUCache: true,
  cacheTTL: 10 * 60 * 1000,
  maxCacheEntries: 50,
  maxCacheMemory: 100 * 1024 * 1024,
  useChunkedParsing: true,
  chunkedParsingThreshold: 2000,
  chunkSize: 1000,
  debug: false,
  useIndexedDB: false,
  idbTTL: 24 * 60 * 60 * 1000,
  onParseProgress: undefined as unknown as (contentType: string, progress: ChunkProgress) => void,
};

export function parseLocalizedString(raw: any, fieldName: string): LocalizedString {
  const base = raw[fieldName] || "";
  return {
    en: raw[`${fieldName}_en`] || base,
    jp: raw[`${fieldName}_jp`] || base,
    cn: raw[`${fieldName}_cn`] || undefined,
    tw: raw[`${fieldName}_tw`] || undefined,
    kr: raw[`${fieldName}_kr`] || undefined,
  };
}

export const createLocalizedString = (value: string): LocalizedString => ({
  en: value,
  jp: value,
});

const DEFAULT_IMAGE = "/placeholder.svg";

function getStableKey(raw: any): string {
  return String(raw.unique_key || raw.id || crypto.randomUUID());
}

function registerInlineContent(type: ContentType, raw: any, content: string | undefined): string {
  const trimmedContent = content?.trim();
  if (!trimmedContent) return "";

  const ref = `api/${type}/${getStableKey(raw)}.md`;
  setExternalMarkdownContent(ref, trimmedContent);
  return ref;
}

function estimateReadTime(content: string | undefined): string {
  const wordCount = content?.trim().split(/\s+/).filter(Boolean).length ?? 0;
  const minutes = Math.max(1, Math.ceil(wordCount / 220));
  return `${minutes} min`;
}

function getStatus(raw: any): "draft" | "published" | "archived" {
  return raw.status || (raw.isPublished ? "published" : "draft");
}

export function transformGuide(raw: any): Guide {
  let contentRef = raw.content_ref || "";
  let pdfAttachment: string | undefined;

  if (contentRef.includes("|")) {
    const parts = contentRef.split("|");
    contentRef = parts[0];
    pdfAttachment = parts[1];
  }

  if (!contentRef && raw.content) {
    contentRef = registerInlineContent("guides", raw, raw.content);
  }

  return {
    id: parseInt(raw.id) || raw.id,
    title: raw.title_en || raw.title || "",
    unique_key: raw.unique_key || String(raw.id),
    summary: raw.summary_en || raw.summary || raw.description || "",
    updated_at: raw.updated_at || raw.updatedAt || new Date().toISOString(),
    author: raw.author || "Admin",
    status: getStatus(raw),
    related_ids: raw.related_ids ? raw.related_ids.split("|") : [],
    content_ref: contentRef,
    pdf_attachment: pdfAttachment,
    read_time: raw.read_time || estimateReadTime(raw.content),
    image: raw.image || DEFAULT_IMAGE,
    localizedTitle: parseLocalizedString(raw, "title"),
    localizedSummary: parseLocalizedString(raw, "description"),
    content: createLocalizedString(raw.content || contentRef || ""),
  };
}

function mapBackendQuestionType(
  type: string | undefined,
): "single_choice" | "multiple_choice" | "text_input" {
  switch (type) {
    case "MULTIPLE_CHOICE":
      return "multiple_choice";
    case "TEXT_ANSWER":
      return "text_input";
    case "SINGLE_CHOICE":
    case "TRUE_FALSE":
    default:
      return "single_choice";
  }
}

function buildQuestionsMarkdown(rawQuestions: any[] | undefined): string {
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) return "";

  return rawQuestions
    .map((question, index) => {
      const type = mapBackendQuestionType(question.type);
      const lines = [`# Question ${index + 1}`, `type: ${type}`, `points: ${question.points || 1}`];

      if (type === "text_input") {
        lines.push(`answer: ${question.answer || question.correctAnswer || "Not provided"}`);
      }

      lines.push("", question.text || question.content || `Question ${index + 1}`);

      if (type !== "text_input") {
        const options = Array.isArray(question.options) ? question.options : [];
        lines.push("");
        for (const option of options) {
          lines.push(`- ${option.isCorrect ? "[x]" : "[ ]"} ${option.text}`);
        }
      }

      if (question.explanation) {
        lines.push("", "## Explanation", question.explanation);
      }

      return lines.join("\n");
    })
    .join("\n\n---\n\n");
}

export function transformQuiz(raw: any): Quiz {
  const generatedQuestionsRef = registerInlineContent(
    "quizzes",
    raw,
    buildQuestionsMarkdown(raw.questions),
  );

  return {
    id: parseInt(raw.id) || raw.id,
    unique_key: raw.unique_key || String(raw.id),
    image: raw.image || DEFAULT_IMAGE,
    difficulty: (raw.difficulty as Quiz["difficulty"]) || "Easy",
    time_limit: parseInt(raw.time_limit) || (raw.timeLimitMin ? raw.timeLimitMin * 60 : 0),
    question_count: parseInt(raw.question_count) || (raw.questions ? raw.questions.length : 0),
    questions_ref: raw.questions_ref || generatedQuestionsRef,
    status: getStatus(raw) as Quiz["status"],
    updated_at: raw.updated_at || raw.updatedAt || new Date().toISOString(),
    author: raw.author || "Admin",
    name: parseLocalizedString(raw, "title"),
    description: parseLocalizedString(raw, "description"),
  };
}

function buildTrainingMarkdown(raw: any): string {
  if (raw.content) return raw.content;

  const lessons = Array.isArray(raw.lessons)
    ? [...raw.lessons].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : [];

  return lessons
    .map((lesson) => [`# ${lesson.title || "Lesson"}`, "", lesson.content || ""].join("\n"))
    .join("\n\n");
}

export function transformTraining(raw: any, index = 0): Training {
  const generatedContentRef = registerInlineContent("trainings", raw, buildTrainingMarkdown(raw));

  return {
    id: parseInt(raw.id) || raw.id,
    unique_key: raw.unique_key || String(raw.id),
    day: parseInt(raw.day) || raw.order || index + 1,
    content_ref: raw.content_ref || generatedContentRef,
    image: raw.image || DEFAULT_IMAGE,
    related_guide_ids: raw.related_guide_ids ? raw.related_guide_ids.split("|") : [],
    related_quiz_ids: raw.related_quiz_ids ? raw.related_quiz_ids.split("|") : [],
    author: raw.author || "",
    status: getStatus(raw),
    localizedTitle: parseLocalizedString(raw, "title"),
    localizedSummary: parseLocalizedString(raw, "description"),
  };
}

export type ContentType = "guides" | "quizzes" | "trainings";

export class ContentLoadError extends Error {
  constructor(
    public contentType: string,
    public cause: Error | string[],
  ) {
    const message = Array.isArray(cause)
      ? `Failed to load ${contentType}: ${cause.join(", ")}`
      : `Failed to load ${contentType}: ${cause.message}`;
    super(message);
    this.name = "ContentLoadError";
  }
}

export class ContentLoader {
  private static instance: ContentLoader;
  private config: Required<ContentLoaderConfig>;
  private lruCache: LRUCache<unknown[]>;
  private idbCache: IndexedDBCache<unknown[]> | null = null;
  private simpleCache: Map<string, unknown[]> = new Map();
  private pendingRequests: Map<string, Promise<unknown[]>> = new Map();
  private lookupByKey = new Map<string, Map<string, any>>();
  private lookupByIndex = new Map<string, Map<number, any>>();

  private constructor(config: ContentLoaderConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.lruCache = new LRUCache<unknown[]>({
      maxEntries: this.config.maxCacheEntries,
      maxMemorySize: this.config.maxCacheMemory,
      ttl: this.config.cacheTTL,
    });
  }

  static getInstance(config?: ContentLoaderConfig): ContentLoader {
    if (!ContentLoader.instance) ContentLoader.instance = new ContentLoader(config);
    return ContentLoader.instance;
  }

  async load<T>(type: ContentType): Promise<T[]> {
    const cached = this.getCached<T>(type);
    if (cached) return cached;

    if (this.pendingRequests.has(type)) return this.pendingRequests.get(type) as Promise<T[]>;

    const request = this.fetchAndParse<T>(type);
    this.pendingRequests.set(type, request as Promise<unknown[]>);

    try {
      const data = await request;
      this.setCache(type, data);
      this.buildLookupMaps(type, data as any);
      return data;
    } finally {
      this.pendingRequests.delete(type);
    }
  }

  private async fetchAndParse<T>(type: ContentType): Promise<T[]> {
    try {
      const headers: Record<string, string> = {};
      const projectId = localStorage.getItem("currentProjectId");
      if (projectId) {
        headers["x-project-id"] = projectId;
      }

      // We might also want to add Authorization header here if needed for protected routes
      const token = localStorage.getItem("accessToken");
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/v1/${type}`, {
        headers,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const json = await response.json();
      const rawData = json.data || [];
      const transformer = this.getTransformer(type);

      return rawData.map((item: any, index: number) => transformer(item, index)) as T[];
    } catch (error: any) {
      throw new ContentLoadError(type, [error.message]);
    }
  }

  private getTransformer(type: ContentType): (raw: any, index?: number) => any {
    switch (type) {
      case "guides":
        return transformGuide;
      case "quizzes":
        return transformQuiz;
      case "trainings":
        return transformTraining;
    }
  }

  private buildLookupMaps(type: string, items: any[]): void {
    const byKey = new Map();
    const byIndex = new Map();
    for (const item of items) {
      byKey.set(item.unique_key, item);
      byIndex.set(item.id, item);
    }
    this.lookupByKey.set(type, byKey);
    this.lookupByIndex.set(type, byIndex);
  }

  getItemByKey<T>(type: ContentType, key: string): T | undefined {
    return this.lookupByKey.get(type)?.get(key);
  }

  private getCached<T>(key: string): T[] | undefined {
    return this.lruCache.get(key) as T[] | undefined;
  }

  private setCache<T>(key: string, data: T[]): void {
    this.lruCache.set(key, data);
  }

  getCacheStats(): CacheStats {
    return this.lruCache.getStats();
  }

  // Specialized load methods for typed access
  async loadGuides(): Promise<Guide[]> {
    return this.load<Guide>("guides");
  }

  async loadQuizzes(): Promise<Quiz[]> {
    return this.load<Quiz>("quizzes");
  }
  async loadTrainings(): Promise<Training[]> {
    return this.load<Training>("trainings");
  }

  // Getter methods for cached data
  getGuides(): Guide[] {
    return (this.lruCache.get("guides") || []) as Guide[];
  }

  getQuizzes(): Quiz[] {
    return (this.lruCache.get("quizzes") || []) as Quiz[];
  }

  getTrainings(): Training[] {
    return (this.lruCache.get("trainings") || []) as Training[];
  }

  getGuideByUniqueKey(key: string): Guide | undefined {
    return this.getItemByKey<Guide>("guides", key);
  }

  getQuizByUniqueKey(key: string): Quiz | undefined {
    return this.getItemByKey<Quiz>("quizzes", key);
  }

  getTrainingByUniqueKey(key: string): Training | undefined {
    return this.getItemByKey<Training>("trainings", key);
  }
}

export const contentLoader = ContentLoader.getInstance();
