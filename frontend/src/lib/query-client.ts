import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: 2,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

const CONTENT_KEYS = ["guides", "quizzes", "trainings"] as const;

const SINGULAR_MAP: Record<(typeof CONTENT_KEYS)[number], string> = {
  guides: "guide",
  quizzes: "quiz",
  trainings: "training",
};

function buildContentQueryKeys() {
  const all = ["content"] as const;
  const keys = { all } as unknown as Record<string, (key?: string) => readonly unknown[]>;

  for (const plural of CONTENT_KEYS) {
    keys[plural] = () => [...all, plural] as const;
    keys[SINGULAR_MAP[plural]] = (key?: string) =>
      [...all, plural, key].filter(Boolean) as unknown as readonly unknown[];
  }
  return keys;
}

export const queryKeys = {
  content: buildContentQueryKeys(),
  markdown: (contentRef: string) => ["markdown", contentRef] as const,
  search: {
    all: ["search"] as const,
    results: (query: string) => [...(["search"] as const), query] as const,
  },
} as const;
