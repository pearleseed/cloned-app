import { isWindowsPath, isUnixAbsolutePath } from "./image-loader";
import { marked } from "marked";

export interface MarkdownLoaderConfig {
  basePath: string;
  useExternalFiles: boolean;
}

const DEFAULT_CONFIG: MarkdownLoaderConfig = {
  basePath: "",
  useExternalFiles: false,
};

let globalConfig: MarkdownLoaderConfig = { ...DEFAULT_CONFIG };

export function setMarkdownLoaderConfig(config: Partial<MarkdownLoaderConfig>): void {
  globalConfig = { ...globalConfig, ...config };
}

export function getMarkdownLoaderConfig(): MarkdownLoaderConfig {
  return { ...globalConfig };
}

export function resetMarkdownLoaderConfig(): void {
  globalConfig = { ...DEFAULT_CONFIG };
}

export function setMarkdownBasePath(basePath: string): void {
  globalConfig.basePath = basePath;
  globalConfig.useExternalFiles = basePath.length > 0;
}

export function getMarkdownBasePath(): string {
  return globalConfig.basePath;
}

const guideModules = import.meta.glob("../data/guides/*.md", {
  query: "?raw",
  import: "default",
  eager: false,
}) as Record<string, () => Promise<string>>;

const quizModules = import.meta.glob("../data/quizzes/*.md", {
  query: "?raw",
  import: "default",
  eager: false,
}) as Record<string, () => Promise<string>>;

const trainingModules = import.meta.glob("../data/trainings/*.md", {
  query: "?raw",
  import: "default",
  eager: false,
}) as Record<string, () => Promise<string>>;

export function resolveMarkdownPath(contentRef: string): string {
  const { basePath } = globalConfig;

  if (!basePath) {
    return contentRef;
  }

  const normalizedRef = contentRef.replace(/^\.?\//, "");

  if (isWindowsPath(basePath)) {
    const normalizedBase = basePath.replace(/\\+$/, "").replace(/\/+$/, "");
    const filename = normalizedRef.split("/").pop() || normalizedRef;
    return `${normalizedBase}\\${filename}`;
  }

  if (isUnixAbsolutePath(basePath)) {
    const normalizedBase = basePath.replace(/\/+$/, "");
    const filename = normalizedRef.split("/").pop() || normalizedRef;
    return `${normalizedBase}/${filename}`;
  }

  const normalizedBase = basePath.replace(/\/+$/, "");
  const filename = normalizedRef.split("/").pop() || normalizedRef;
  return `${normalizedBase}/${filename}`;
}

const MARKDOWN_CACHE_TTL_MS = 30 * 60 * 1000; // aligns with TanStack Query gcTime

interface CacheEntry {
  content: string;
  timestamp: number;
}

const markdownCache = new Map<string, CacheEntry>();
const externalContentCache = new Map<string, string>();

function getCachedMarkdown(contentRef: string): string | null {
  const entry = markdownCache.get(contentRef);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > MARKDOWN_CACHE_TTL_MS) {
    markdownCache.delete(contentRef);
    return null;
  }
  return entry.content;
}

export function getMarkdownContent(contentRef: string): string | null {
  const cached = getCachedMarkdown(contentRef);
  if (cached) return cached;

  if (globalConfig.useExternalFiles && externalContentCache.has(contentRef)) {
    return externalContentCache.get(contentRef)!;
  }

  return null;
}

function normalizeContentRef(ref: string): string {
  return ref.replace(/^\.?\//, "").replace(/\\/g, "/");
}

function normalizeGlobKey(path: string): string {
  return path.replace(/\?.*$/, "").replace(/\\/g, "/");
}

function findBundledLoader(contentRef: string): (() => Promise<string>) | null {
  const ref = normalizeContentRef(contentRef);

  const findIn = (modules: Record<string, () => Promise<string>>) => {
    for (const path of Object.keys(modules)) {
      if (normalizeGlobKey(path).endsWith(ref)) return modules[path];
    }
    return null;
  };

  return findIn(guideModules) ?? findIn(quizModules) ?? findIn(trainingModules) ?? null;
}

export async function loadMarkdownContentAsync(contentRef: string): Promise<string | null> {
  const cached = getCachedMarkdown(contentRef);
  if (cached) return cached;

  if (externalContentCache.has(contentRef)) {
    return externalContentCache.get(contentRef)!;
  }

  if (!globalConfig.useExternalFiles) {
    const loader = findBundledLoader(contentRef);
    if (loader) {
      const content = await loader();
      markdownCache.set(contentRef, { content, timestamp: Date.now() });
      return content;
    }
    return null;
  }

  const fullPath = resolveMarkdownPath(contentRef);

  console.warn(
    `External markdown loading requires pre-loading. ` +
      `Path: ${fullPath}. Use setExternalMarkdownContent() to pre-load.`,
  );

  return null;
}

export function setExternalMarkdownContent(contentRef: string, content: string): void {
  externalContentCache.set(contentRef, content);
}

export function setExternalMarkdownContents(contents: Record<string, string>): void {
  for (const [ref, content] of Object.entries(contents)) {
    externalContentCache.set(ref, content);
  }
}

export function clearExternalMarkdownCache(): void {
  externalContentCache.clear();
}

export interface MarkdownSection {
  level: number;
  title: string;
  content: string;
  id: string;
  hierarchy: string[];
  parentIds: string[];
  breadcrumbs: string;
}

const vietnameseMap: Record<string, string> = {
  à: "a",
  á: "a",
  ả: "a",
  ã: "a",
  ạ: "a",
  ă: "a",
  ằ: "a",
  ắ: "a",
  ẳ: "a",
  ẵ: "a",
  ặ: "a",
  â: "a",
  ầ: "a",
  ấ: "a",
  ẩ: "a",
  ẫ: "a",
  ậ: "a",
  đ: "d",
  è: "e",
  é: "e",
  ẻ: "e",
  ẽ: "e",
  ẹ: "e",
  ê: "e",
  ề: "e",
  ế: "e",
  ể: "e",
  ễ: "e",
  ệ: "e",
  ì: "i",
  í: "i",
  ỉ: "i",
  ĩ: "i",
  ị: "i",
  ò: "o",
  ó: "o",
  ỏ: "o",
  õ: "o",
  ọ: "o",
  ô: "o",
  ồ: "o",
  ố: "o",
  ổ: "o",
  ỗ: "o",
  ộ: "o",
  ơ: "o",
  ờ: "o",
  ớ: "o",
  ở: "o",
  ỡ: "o",
  ợ: "o",
  ù: "u",
  ú: "u",
  ủ: "u",
  ũ: "u",
  ụ: "u",
  ư: "u",
  ừ: "u",
  ứ: "u",
  ử: "u",
  ữ: "u",
  ự: "u",
  ỳ: "y",
  ý: "y",
  ỷ: "y",
  ỹ: "y",
  ỵ: "y",
};

export function normalizeVietnamese(text: string): string {
  return text
    .split("")
    .map((char) => vietnameseMap[char] || vietnameseMap[char.toLowerCase()] || char)
    .join("");
}

export function generateId(text: string): string {
  return normalizeVietnamese(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseMarkdownSections(markdown: string): MarkdownSection[] {
  const processed = preprocessMarkdown(markdown);
  const tokens = marked.lexer(processed);
  const sections: MarkdownSection[] = [];
  let currentSection: MarkdownSection | null = null;
  let contentTokens: any[] = [];

  const headerStack: Array<{ level: number; title: string; id: string }> = [];

  const flushSection = () => {
    if (currentSection) {
      currentSection.content = contentTokens
        .map((t) => t.raw)
        .join("")
        .trim();
      sections.push(currentSection);
      contentTokens = [];
    }
  };

  for (const token of tokens) {
    if (token.type === "heading") {
      flushSection();

      const level = token.depth;
      const title = token.text;
      const id = generateId(title);

      while (headerStack.length > 0 && headerStack[headerStack.length - 1].level >= level) {
        headerStack.pop();
      }

      const hierarchy = headerStack.map((h) => h.title);
      const parentIds = headerStack.map((h) => h.id);
      const breadcrumbs = hierarchy.join(" > ");

      currentSection = {
        level,
        title,
        content: "",
        id,
        hierarchy,
        parentIds,
        breadcrumbs,
      };

      headerStack.push({ level, title, id });
    } else if (currentSection) {
      contentTokens.push(token);
    }
  }

  flushSection();
  return sections;
}

export function preprocessMarkdown(content: string): string {
  let processed = content;

  processed = processed.replace(/==([^=]+)==/g, "<mark>$1</mark>");

  processed = processed.replace(
    /:::(note|warning|tip|caution|important)\n([\s\S]*?):::/gi,
    (_, type, content) => {
      const icons: Record<string, string> = {
        note: "ℹ️",
        tip: "💡",
        warning: "⚠️",
        caution: "🔴",
        important: "❗",
      };
      const icon = icons[type.toLowerCase()] || "ℹ️";
      return `> ${icon} **${type.toUpperCase()}**\n>\n> ${content.trim().split("\n").join("\n> ")}`;
    },
  );

  const segments = processed.split(/(```[\s\S]*?```)/g);
  for (let i = 0; i < segments.length; i++) {
    if (i % 2 === 1) continue;

    let seg = segments[i];

    seg = seg.replace(/\\n/g, "\n");

    seg = seg.replace(/^(#{1,6}\s+.+)\n([-*+]\s)/gm, "$1\n\n$2");
    seg = seg.replace(/^(#{1,6}\s+.+)\n(\d+[.)]\s)/gm, "$1\n\n$2");

    seg = seg.replace(/^([^\n#>-].+)\n(#{1,6}\s+)/gm, "$1\n\n$2");

    seg = seg.replace(/\n{4,}/g, "\n\n\n");

    segments[i] = seg;
  }
  processed = segments.join("");

  return processed;
}

export function markdownToHtml(markdown: string): string {
  const processed = preprocessMarkdown(markdown);
  return marked.parse(processed, { async: false }) as string;
}

export function getAvailableGuides(): string[] {
  return Object.keys(guideModules).map((path) => {
    const match = path.match(/[^/]+\.md$/);
    return match ? match[0] : path;
  });
}

export async function preloadGuides(): Promise<void> {
  await Promise.all(
    Object.entries(guideModules).map(async ([path, loader]) => {
      const match = path.match(/[^/]+\.md$/);
      if (match) {
        const content = await loader();
        markdownCache.set(match[0], { content, timestamp: Date.now() });
      }
    }),
  );
}

export function clearMarkdownCache(): void {
  markdownCache.clear();
  externalContentCache.clear();
}

export function hasMarkdownContent(contentRef: string): boolean {
  if (markdownCache.has(contentRef) || externalContentCache.has(contentRef)) {
    return true;
  }
  return findBundledLoader(contentRef) !== null;
}
