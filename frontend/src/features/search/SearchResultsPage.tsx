/**
 * SearchResultsPage (Standalone Version)
 * Optimized search results interface with:
 * - FlexSearch indexed search (O(1) performance)
 * - Pagination for manageable data
 * - Debounced search input
 * - Filter chips by content type (Guides, Trainings, Quizzes)
 */

import { useState, useMemo, useEffect, useDeferredValue, useRef, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Header from "@/shared/layouts/Header";
import { Breadcrumb } from "@/shared/components";
import { ResponsiveContainer } from "@/shared/components";
import { useAuth } from "@/shared/contexts/AuthContext";
import { Card } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/shared/components/ui/pagination";
import {
  Search,
  X,
  SlidersHorizontal,
  BookOpen,
  GraduationCap,
  HelpCircle,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { searchIndexService, type IndexedSearchResult } from "@/lib/services";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { useTranslation } from "@/shared/hooks/useTranslation";
import { usePagination } from "@/shared/hooks/usePagination";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { cn } from "@/lib/utils";
import { DatasetImage } from "@/shared/components";

// Configuration
const ITEMS_PER_PAGE = 24;

const CONTENT_TYPE_CONFIG: Record<
  "guide" | "training" | "quiz",
  { label: string; icon: any; color: string; bgColor: string }
> = {
  guide: {
    label: "Guides",
    icon: BookOpen,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
  },
  training: {
    label: "Trainings",
    icon: GraduationCap,
    color: "text-green-500",
    bgColor: "bg-green-500/10",
  },
  quiz: {
    label: "Quizzes",
    icon: HelpCircle,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
  },
};

const CONTENT_TYPE_ORDER: ("guide" | "training" | "quiz")[] = ["guide", "training", "quiz"];

const EMPTY_TYPE_COUNTS: Record<"guide" | "training" | "quiz" | "all", number> = {
  all: 0,
  guide: 0,
  training: 0,
  quiz: 0,
};

type SortOption = "relevance" | "a-z" | "z-a";
type FilterType = "all" | "guide" | "training" | "quiz";

// Memoized search result card
function SearchResultCard({ result }: { result: IndexedSearchResult }) {
  const config = CONTENT_TYPE_CONFIG[result.type as keyof typeof CONTENT_TYPE_CONFIG];
  if (!config) return null;
  const Icon = config.icon;

  return (
    <Link to={result.url}>
      <Card className="group cursor-pointer overflow-hidden border-border/50 bg-card shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
        <div className="flex items-center gap-4 p-4">
          <div className="relative shrink-0 w-16 h-16 rounded-xl overflow-hidden bg-muted ring-2 ring-transparent transition-all">
            <DatasetImage
              src={result.image || "/placeholder.svg"}
              fallback="/placeholder.svg"
              alt={result.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                {result.title}
              </h3>
              {result.badge && (
                <Badge variant={result.badgeVariant as any} className="shrink-0 text-xs">
                  {result.badge}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium",
                  config.bgColor,
                  config.color,
                )}
              >
                <Icon className="h-3 w-3" />
                {config.label.slice(0, -1)}
              </div>
              {result.subtitle && (
                <span className="text-sm text-muted-foreground truncate">{result.subtitle}</span>
              )}
            </div>
          </div>

          <ArrowRight className="h-5 w-5 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all" />
        </div>
      </Card>
    </Link>
  );
}

// Type filter chip component
function TypeFilterChip({
  type,
  count,
  isActive,
  onClick,
}: {
  type: FilterType;
  count: number;
  isActive: boolean;
  onClick: () => void;
}) {
  if (type === "all") {
    return (
      <button
        onClick={onClick}
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
          isActive
            ? "bg-primary text-primary-foreground shadow-md"
            : "bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground",
        )}
      >
        All
        <Badge
          variant="secondary"
          className={cn("h-5", isActive && "bg-primary-foreground/20 text-primary-foreground")}
        >
          {count}
        </Badge>
      </button>
    );
  }

  const config = CONTENT_TYPE_CONFIG[type];
  const Icon = config.icon;

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
        isActive
          ? cn(config.bgColor, config.color, "shadow-md ring-2 ring-current/20")
          : "bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" />
      {config.label}
      <Badge variant="secondary" className="h-5">
        {count}
      </Badge>
    </button>
  );
}

// Paginated results for standard pagination
function PaginatedResults({
  results,
  pagination,
}: {
  results: IndexedSearchResult[];
  pagination: ReturnType<typeof usePagination>;
}) {
  const paginatedResults = results.slice(pagination.startIndex, pagination.endIndex);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
        {paginatedResults.map((result) => (
          <SearchResultCard key={`${result.type}-${result.id}`} result={result} />
        ))}
      </div>

      {pagination.totalPages > 1 && (
        <Pagination className="mt-8">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={pagination.previousPage}
                className={cn(
                  "cursor-pointer",
                  !pagination.hasPrevious && "pointer-events-none opacity-50",
                )}
              />
            </PaginationItem>

            {/* First page */}
            {pagination.pageRange[0] > 1 && (
              <>
                <PaginationItem>
                  <PaginationLink onClick={() => pagination.goToPage(1)} className="cursor-pointer">
                    1
                  </PaginationLink>
                </PaginationItem>
                {pagination.pageRange[0] > 2 && (
                  <PaginationItem>
                    <PaginationEllipsis />
                  </PaginationItem>
                )}
              </>
            )}

            {/* Page range */}
            {pagination.pageRange.map((page) => (
              <PaginationItem key={page}>
                <PaginationLink
                  isActive={pagination.currentPage === page}
                  onClick={() => pagination.goToPage(page)}
                  className="cursor-pointer"
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            ))}

            {/* Last page */}
            {pagination.pageRange[pagination.pageRange.length - 1] < pagination.totalPages && (
              <>
                {pagination.pageRange[pagination.pageRange.length - 1] <
                  pagination.totalPages - 1 && (
                  <PaginationItem>
                    <PaginationEllipsis />
                  </PaginationItem>
                )}
                <PaginationItem>
                  <PaginationLink
                    onClick={() => pagination.goToPage(pagination.totalPages)}
                    className="cursor-pointer"
                  >
                    {pagination.totalPages}
                  </PaginationLink>
                </PaginationItem>
              </>
            )}

            <PaginationItem>
              <PaginationNext
                onClick={pagination.nextPage}
                className={cn(
                  "cursor-pointer",
                  !pagination.hasNext && "pointer-events-none opacity-50",
                )}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </>
  );
}

const SearchResultsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentLanguage } = useLanguage();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  const urlQuery = searchParams.get("q") || "";
  useDocumentTitle(
    urlQuery ? `${t("searchResults.title")}: ${urlQuery}` : t("searchResults.title"),
  );

  // State
  const [loading, setLoading] = useState(true);
  const [indexReady, setIndexReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [initAttempt, setInitAttempt] = useState(0);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [sortBy, setSortBy] = useState<SortOption>("relevance");

  // Debounced query for search
  const deferredQuery = useDeferredValue(query);
  const isSearching = query !== deferredQuery;

  // Initialize search index
  useEffect(() => {
    if (!isAuthenticated) return;
    
    let cancelled = false;

    async function initialize() {
      try {
        if (!cancelled) {
          setLoading(true);
          setInitError(null);
        }

        await searchIndexService.buildIndexes();
        if (!cancelled) setIndexReady(true);
      } catch (error) {
        console.error("Failed to initialize search index:", error);
        if (!cancelled) {
          setInitError("Unable to initialize search. Please try again.");
          setIndexReady(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [initAttempt, isAuthenticated]);

  // Sync query from URL
  useEffect(() => {
    const urlQuery = searchParams.get("q") || "";
    setQuery(urlQuery);
  }, [searchParams]);

  // Search results
  const searchResults = useMemo(() => {
    if (!indexReady || !deferredQuery.trim()) {
      return { results: [], total: 0, hasMore: false, searchTime: 0 };
    }

    const types = filterType === "all" ? undefined : [filterType];

    return searchIndexService.search(deferredQuery, {
      limit: 250,
      types: types as any,
      language: currentLanguage,
    });
  }, [deferredQuery, filterType, currentLanguage, indexReady]);

  // Sort results
  const sortedResults = useMemo(() => {
    const results = [...searchResults.results];

    if (sortBy === "a-z") {
      results.sort((a, b) => a.title.localeCompare(b.title, currentLanguage));
    } else if (sortBy === "z-a") {
      results.sort((a, b) => b.title.localeCompare(a.title, currentLanguage));
    }

    return results;
  }, [searchResults.results, sortBy, currentLanguage]);

  // Type counts
  const typeCounts = useMemo(() => {
    if (!indexReady || !deferredQuery.trim()) return { ...EMPTY_TYPE_COUNTS };
    if (filterType === "all") {
      const counts = { ...EMPTY_TYPE_COUNTS };
      for (const r of searchResults.results) {
        const type = r.type as keyof typeof EMPTY_TYPE_COUNTS;
        if (counts[type] !== undefined) {
          counts[type] = (counts[type] ?? 0) + 1;
        }
      }
      counts.all = searchResults.results.length;
      return counts;
    }
    return searchIndexService.getTypeCounts(deferredQuery) as any;
  }, [deferredQuery, indexReady, filterType, searchResults.results]);

  // Pagination
  const pagination = usePagination({
    totalItems: sortedResults.length,
    itemsPerPage: ITEMS_PER_PAGE,
  });

  const isFirstRender = useRef(true);
  const paginationResetRef = useRef(pagination.reset);
  paginationResetRef.current = pagination.reset;

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    paginationResetRef.current();
  }, [filterType, deferredQuery]);

  // Handlers
  const handleSearchSubmit = useCallback(() => {
    if (query.trim()) {
      setSearchParams({ q: query.trim() });
    }
  }, [query, setSearchParams]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") handleSearchSubmit();
    },
    [handleSearchSubmit],
  );

  const clearSearch = useCallback(() => {
    setQuery("");
    setSearchParams({});
  }, [setSearchParams]);

  const handleFilterChange = useCallback((type: FilterType) => {
    setFilterType(type);
  }, []);

  const handleRetryInitialize = useCallback(() => {
    setInitAttempt((prev) => prev + 1);
  }, []);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
          <ResponsiveContainer>
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-muted-foreground">Loading search index...</p>
            </div>
          </ResponsiveContainer>
        </main>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
          <ResponsiveContainer>
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
              <p className="text-destructive font-medium">{initError}</p>
              <Button onClick={handleRetryInitialize}>{t("chatbot.retry") || "Retry"}</Button>
            </div>
          </ResponsiveContainer>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
        <ResponsiveContainer>
          <Breadcrumb items={[{ label: t("searchResults.breadcrumb") }]} />

          {/* Header */}
          <div className="mb-8 animate-fade-in">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-2">
              {t("searchResults.title")}
            </h1>
            {deferredQuery.trim() && (
              <p className="text-base sm:text-lg text-muted-foreground">
                {t("searchResults.found")
                  .replace("{count}", sortedResults.length.toString())
                  .replace("{query}", deferredQuery.trim())}
                {searchResults.searchTime > 0 && (
                  <span className="text-xs ml-2 opacity-60">
                    ({searchResults.searchTime.toFixed(1)}ms)
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Search Input */}
          <div className="mb-6">
            <div className="relative flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder={t("searchResults.searchPlaceholder")}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full h-12 pl-12 pr-10 rounded-xl bg-card border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {query && (
                  <button
                    onClick={clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filter Chips */}
          <div className="mb-6 overflow-x-auto pt-1 pb-3">
            <div className="flex items-center gap-2 min-w-max">
              <TypeFilterChip
                type="all"
                count={typeCounts.all}
                isActive={filterType === "all"}
                onClick={() => handleFilterChange("all")}
              />
              {CONTENT_TYPE_ORDER.map(
                (type) =>
                  typeCounts[type] > 0 && (
                    <TypeFilterChip
                      key={type}
                      type={type}
                      count={typeCounts[type]}
                      isActive={filterType === type}
                      onClick={() => handleFilterChange(type)}
                    />
                  ),
              )}
            </div>
          </div>

          {/* Sort & Info */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">
                {t("searchResults.showing").replace("{count}", sortedResults.length.toString())}
              </p>
            </div>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="w-[160px] h-10 bg-card border-border/50">
                <SlidersHorizontal className="h-4 w-4 mr-2" />
                <SelectValue placeholder={t("filter.sortBy")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="relevance">{t("sort.relevance")}</SelectItem>
                <SelectItem value="a-z">{t("sort.az")}</SelectItem>
                <SelectItem value="z-a">{t("sort.za")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Results */}
          {!deferredQuery.trim() ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-muted/50 flex items-center justify-center">
                <Search className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <p className="text-lg text-muted-foreground mb-2">{t("searchResults.enterSearch")}</p>
              <p className="text-sm text-muted-foreground">{t("searchResults.searchHint")}</p>
            </div>
          ) : isSearching ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : sortedResults.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-muted/50 flex items-center justify-center">
                <Search className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <p className="text-lg font-medium text-foreground mb-2">
                {t("searchResults.noResults")}
              </p>
              <p className="text-muted-foreground">{t("searchResults.tryDifferent")}</p>
            </div>
          ) : (
            <div className="space-y-6">
              <PaginatedResults results={sortedResults} pagination={pagination} />
            </div>
          )}
        </ResponsiveContainer>
      </main>
    </div>
  );
};

export default SearchResultsPage;
