/**
 * PrismCapsuleSearch Component (Standalone Version)
 * Enhanced search bar wrapper with glassmorphism effects.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ArrowRight, BookOpen, GraduationCap, HelpCircle, TrendingUp } from "lucide-react";
import SearchDropdown from "@/features/search/SearchDropdown";
import { getFlattenedResults } from "@/features/search/searchUtils";
import { searchIndexService, type SearchResult, type SearchResults } from "@/lib/services";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { useAuth } from "@/shared/contexts/AuthContext";

export interface PrismCapsuleSearchProps {
  placeholder?: string;
  onSearch?: (query: string) => void;
}

/**
 * ShimmerEffect Sub-component
 */
interface ShimmerEffectProps {
  isActive: boolean;
}

function ShimmerEffect({ isActive }: ShimmerEffectProps) {
  if (!isActive) return null;

  return (
    <div
      className="absolute inset-0 rounded-full overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 bg-linear-to-r from-transparent via-primary/10 to-transparent animate-shimmer"
        style={{ backgroundSize: "200% 100%" }}
      />
    </div>
  );
}

/**
 * JewelButton Sub-component
 */
interface JewelButtonProps {
  onMouseDown: (e: React.MouseEvent) => void;
  isFocused: boolean;
  label: string;
}

function JewelButton({ onMouseDown, isFocused, label }: JewelButtonProps) {
  return (
    <button
      type="button"
      onMouseDown={onMouseDown}
      className={cn(
        "relative h-10 sm:h-12 px-4 sm:px-6 mr-2 rounded-full",
        "bg-primary hover:bg-primary/90",
        "text-primary-foreground font-semibold",
        "shadow-lg shadow-primary/30",
        "transition-all duration-300",
        "hover:shadow-xl hover:shadow-primary/40 hover:scale-105",
        "active:scale-95",
        "group overflow-hidden",
        "before:absolute before:inset-0 before:rounded-full",
        "before:bg-linear-to-b before:from-white/40 before:to-transparent before:opacity-60",
        isFocused && "ring-2 ring-primary/30",
      )}
      aria-label={label}
    >
      <span className="absolute inset-0 rounded-full bg-linear-to-t from-white/0 to-white/20" />
      <span className="relative flex items-center gap-2">
        <span className="hidden sm:inline">{label}</span>
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </span>
    </button>
  );
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

const quickSearches = [
  { label: "Guides", icon: BookOpen, query: "guide" },
  { label: "Trainings", icon: GraduationCap, query: "training" },
  { label: "Quizzes", icon: HelpCircle, query: "quiz" },
];

export function PrismCapsuleSearch({
  placeholder = "Search guides, trainings, quizzes...",
  onSearch,
}: PrismCapsuleSearchProps) {
  const { currentLanguage } = useLanguage();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    guides: [],
    trainings: [],
    quizzes: [],
    total: 0,
  });

  const debouncedQuery = useDebounce(query, 300);
  const flattenedResults = useMemo(() => getFlattenedResults(results), [results]);

  // Pre-build indexes on mount to prepare FlexSearch
  useEffect(() => {
    if (isAuthenticated) {
      searchIndexService.buildIndexes().catch((err) => {
        console.error("Failed to build search indexes:", err);
      });
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!debouncedQuery.trim() || debouncedQuery.length < 2) {
      setResults({ guides: [], trainings: [], quizzes: [], total: 0 });
      setIsLoading(false);
      return;
    }

    async function performSearch() {
      setIsLoading(true);
      try {
        const searchResults = searchIndexService.searchGrouped(debouncedQuery, {
          language: currentLanguage,
          limit: 5,
        });
        setResults(searchResults);
      } catch (error) {
        console.error("Search failed:", error);
      } finally {
        setIsLoading(false);
        setFocusedIndex(-1);
      }
    }
    performSearch();
  }, [debouncedQuery, currentLanguage]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setIsOpen(true);
  }, []);

  const handleSelect = useCallback(
    (result: SearchResult) => {
      setIsOpen(false);
      setQuery("");
      navigate(result.url);
    },
    [navigate],
  );

  const handleSubmit = useCallback(
    (e?: React.MouseEvent) => {
      e?.preventDefault();
      const trimmedQuery = query.trim();
      if (trimmedQuery) {
        onSearch?.(trimmedQuery);
        navigate(`/search?q=${encodeURIComponent(trimmedQuery)}`);
        setIsOpen(false);
      }
    },
    [navigate, onSearch, query],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === "Enter") handleSubmit();
        return;
      }
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setFocusedIndex((prev) => (prev < flattenedResults.length - 1 ? prev + 1 : prev));
          break;
        case "ArrowUp":
          e.preventDefault();
          setFocusedIndex((prev) => (prev > 0 ? prev - 1 : -1));
          break;
        case "Enter":
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < flattenedResults.length) {
            handleSelect(flattenedResults[focusedIndex]);
          } else {
            handleSubmit();
          }
          break;
        case "Escape":
          e.preventDefault();
          setIsOpen(false);
          setFocusedIndex(-1);
          inputRef.current?.focus();
          break;
      }
    },
    [isOpen, focusedIndex, flattenedResults, handleSelect, handleSubmit],
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setFocusedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleFocusChange = useCallback((index: number) => setFocusedIndex(index), []);
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setFocusedIndex(-1);
  }, []);

  const handleQuickSearch = useCallback(
    (searchQuery: string) => navigate(`/search?q=${encodeURIComponent(searchQuery)}`),
    [navigate],
  );

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setIsOpen(false);
            setFocusedIndex(-1);
          }}
        />
      )}

      <div
        ref={containerRef}
        className={cn("relative transition-all duration-300 z-50", isFocused && "scale-105")}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div
          className={cn(
            "relative flex items-center gap-2 rounded-full",
            "transition-all duration-300",
            "bg-background/80 backdrop-blur-xl border border-border/50 shadow-md",
            isFocused && "bg-background border-primary/50 shadow-lg ring-2 ring-primary/20",
          )}
        >
          <ShimmerEffect isActive={isHovered && !isFocused} />
          <div className="absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none">
            <Search
              className={cn(
                "h-5 w-5 transition-colors duration-300",
                isFocused ? "text-primary" : "text-muted-foreground",
              )}
            />
          </div>

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              setIsFocused(true);
              if (query.trim().length >= 2) setIsOpen(true);
            }}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            className={cn(
              "flex-1 h-14 sm:h-16 pl-14 pr-4",
              "bg-transparent text-foreground placeholder:text-muted-foreground",
              "text-base sm:text-lg",
              "outline-none focus:outline-none focus:ring-0",
            )}
            aria-label="Search"
            autoComplete="off"
          />

          <JewelButton onMouseDown={handleSubmit} isFocused={isFocused} label="Search" />
        </div>

        <SearchDropdown
          query={query}
          results={results}
          isOpen={isOpen}
          isLoading={isLoading}
          onClose={handleClose}
          onSelect={handleSelect}
          focusedIndex={focusedIndex}
          onFocusChange={handleFocusChange}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <span className="text-muted-foreground text-sm flex items-center gap-1">
          <TrendingUp className="h-3.5 w-3.5" />
          Quick:
        </span>
        {quickSearches.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() => handleQuickSearch(item.query)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full",
                "bg-background/60 hover:bg-background/80 backdrop-blur-sm",
                "text-foreground text-sm font-medium",
                "transition-all duration-200 hover:scale-105",
                "border border-border/40 hover:border-border/60 shadow-sm",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default PrismCapsuleSearch;
