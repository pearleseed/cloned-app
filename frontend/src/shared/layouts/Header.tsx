import { Search, LogOut, LayoutDashboard } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { LanguageSwitcher } from "@/shared/components";
import { ThemeToggle } from "@/shared/components";
import { DesktopNavigation } from "@/shared/layouts/DesktopNavigation";
import { navigationGroups } from "@/lib/config/navigation";
import SearchDropdown from "@/features/search/SearchDropdown";
import { getFlattenedResults } from "@/features/search/searchUtils";
import { searchService, type SearchResult, type SearchResults } from "@/lib/services";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/shared/hooks/useTranslation";
import { useKeyboardShortcuts } from "@/shared/hooks/useKeyboardShortcuts";
import { useRecentSearches } from "@/shared/hooks/useRecentSearches";
import { useAuth } from "@/shared/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
// import { ProjectSwitcher } from "@/shared/components/ProjectSwitcher";

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

const emptyResults: SearchResults = {
  guides: [],
  quizzes: [],
  trainings: [],
  total: 0,
};

const Header = () => {
  const { t } = useTranslation();
  const { isAuthenticated, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [results, setResults] = useState<SearchResults>(emptyResults);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 300);
  const flattenedResults = useMemo(() => getFlattenedResults(results), [results]);

  const isHomePage = location.pathname === "/";
  const isSearchPage = location.pathname === "/search";
  const showSearch = !isHomePage && !isSearchPage;

  const { searches: recentSearches, addSearch, removeSearch, clearSearches } = useRecentSearches();

  // Translate navigation groups - memoized for performance
  const translatedGroups = useMemo(
    () =>
      navigationGroups.map((group) => ({
        ...group,
        label: t(`nav.${group.label.toLowerCase()}`),
        items: group.items.map((item) => ({
          ...item,
          label: t(`nav.${item.label.toLowerCase()}`),
        })),
      })),
    [t],
  );

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults(emptyResults);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    searchService.searchAsync(debouncedQuery).then((searchResults) => {
      setResults(searchResults);
      setIsLoading(false);
      setFocusedIndex(-1);
    });
  }, [debouncedQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
        setFocusedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useKeyboardShortcuts([
    {
      key: "k",
      metaKey: true,
      ctrlKey: true,
      action: () => {
        if (showSearch && inputRef.current) {
          inputRef.current.focus();
          setSearchOpen(true);
        }
      },
    },
    {
      key: "Escape",
      action: () => {
        setSearchOpen(false);
        setFocusedIndex(-1);
        inputRef.current?.blur();
      },
    },
  ]);

  const handleSelect = useCallback(
    (result: SearchResult) => {
      setSearchOpen(false);
      setQuery("");
      navigate(result.url);
    },
    [navigate],
  );

  const handleSubmit = useCallback(() => {
    if (query.trim()) {
      addSearch(query.trim());
      setSearchOpen(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  }, [query, addSearch, navigate]);

  const handleRecentSearchSelect = useCallback(
    (search: string) => {
      setQuery(search);
      addSearch(search);
      setSearchOpen(false);
      navigate(`/search?q=${encodeURIComponent(search)}`);
    },
    [addSearch, navigate],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!searchOpen) {
      if (e.key === "Enter") handleSubmit();
      return;
    }

    // Determine the list length based on whether we're showing results or recent searches
    const isShowingRecentSearches = !query.trim() && recentSearches.length > 0;
    const listLength = isShowingRecentSearches ? recentSearches.length : flattenedResults.length;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setFocusedIndex((prev) => Math.min(prev + 1, listLength - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(prev - 1, -1));
        break;
      case "Enter":
        e.preventDefault();
        if (isShowingRecentSearches && focusedIndex >= 0 && focusedIndex < recentSearches.length) {
          handleRecentSearchSelect(recentSearches[focusedIndex]);
        } else if (focusedIndex >= 0 && focusedIndex < flattenedResults.length) {
          handleSelect(flattenedResults[focusedIndex]);
        } else {
          handleSubmit();
        }
        break;
      case "Escape":
        e.preventDefault();
        setSearchOpen(false);
        setFocusedIndex(-1);
        break;
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link sr-only focus:not-sr-only">
        {t("a11y.skipToMain")}
      </a>
      <div className="fixed top-4 inset-x-0 z-50 flex justify-center w-full px-4 pointer-events-none">
        <header
          role="banner"
          className={cn(
            "pointer-events-auto w-[90%] max-w-[1600px]",
            "rounded-full border border-border",
            "bg-background",
            "shadow-md dark:shadow-xl",
            "transition-all duration-500 hover:border-border/80 hover:shadow-lg",
          )}
        >
          <div className="flex h-14 items-center justify-between px-4 md:px-6">
            {/* Logo with enhanced styling */}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                window.location.href = "/";
              }}
              className={cn(
                "group flex items-center gap-2.5 shrink-0",
                "focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 rounded-full px-2 py-1",
                "transition-all duration-300 hover:bg-muted/40",
              )}
            >
              <span
                className={cn(
                  "text-lg font-black tracking-tight hidden sm:block",
                  "bg-linear-to-r from-foreground to-foreground/80 bg-clip-text text-transparent",
                  "group-hover:from-primary group-hover:to-secondary",
                  "transition-all duration-300",
                )}
              >
                {t("app.title")}
              </span>
            </a>

            {/* Strictly Centered Navigation */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
              <DesktopNavigation groups={translatedGroups} />
            </div>

            <div className="flex items-center gap-2 shrink-0 z-10">
              {showSearch && (
                <div ref={containerRef} className="relative w-9 h-9 sm:w-10 sm:h-10">
                  {/* Search - Premium Style */}
                  <div
                    className={cn(
                      "absolute top-0 right-0 z-20",
                      "transition-all duration-300 ease-in-out",
                      searchFocused || query ? "w-56 xl:w-64" : "w-9 sm:w-10",
                    )}
                  >
                    <div
                      onClick={() => {
                        if (!searchFocused && inputRef.current) {
                          inputRef.current.focus();
                        }
                      }}
                      className={cn(
                        "relative flex items-center overflow-hidden group",
                        "rounded-full border transition-all duration-300 ease-in-out h-9 sm:h-10",
                        searchFocused || query
                          ? "border-primary/50 bg-background/95 shadow-lg shadow-primary/10"
                          : "border-transparent bg-transparent cursor-pointer",
                      )}
                    >
                      <Search
                        className={cn(
                          "absolute left-2.5 sm:left-3 h-4 w-4 pointer-events-none transition-colors duration-200 z-10",
                          searchFocused || query
                            ? "text-primary"
                            : "text-muted-foreground group-hover:text-foreground",
                        )}
                      />
                      <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setSearchOpen(true);
                          if (e.target.value.trim()) setIsLoading(true);
                        }}
                        onKeyDown={handleKeyDown}
                        onFocus={() => {
                          setSearchOpen(true);
                          setSearchFocused(true);
                        }}
                        onBlur={() => setSearchFocused(false)}
                        placeholder={t("search.placeholder")}
                        className={cn(
                          "h-full w-full pl-9 pr-14 bg-transparent text-sm",
                          "placeholder:text-muted-foreground/70",
                          "focus:outline-none",
                          "transition-all duration-300",
                          !searchFocused && !query && "opacity-0 cursor-pointer",
                        )}
                      />
                      {/* Keyboard shortcut hint */}
                      <div
                        className={cn(
                          "absolute right-1.5 flex items-center gap-1 pointer-events-none transition-opacity duration-300",
                          "text-[10px] text-muted-foreground/60",
                          searchFocused || (!searchFocused && !query) ? "opacity-0" : "opacity-100",
                        )}
                      >
                        <kbd className="flex items-center justify-center h-5 w-5 rounded bg-muted/80 border border-border/50 font-medium">
                          <span className="text-xs font-sans font-semibold">/</span>
                        </kbd>
                      </div>
                    </div>
                    <SearchDropdown
                      query={query}
                      results={results}
                      isOpen={searchOpen && (query.trim().length > 0 || recentSearches.length > 0)}
                      isLoading={isLoading}
                      onClose={() => setSearchOpen(false)}
                      onSelect={handleSelect}
                      focusedIndex={focusedIndex}
                      onFocusChange={setFocusedIndex}
                      className="w-[420px] left-1/2 -translate-x-1/2 mt-2 rounded-2xl"
                      recentSearches={recentSearches}
                      onRecentSearchClick={handleRecentSearchSelect}
                      onClearRecentSearches={clearSearches}
                      onRemoveRecentSearch={removeSearch}
                    />
                  </div>
                </div>
              )}

              {/* {isAuthenticated && (
                <div className="hidden lg:flex items-center mr-1">
                  <ProjectSwitcher />
                </div>
              )} */}

              <div className="hidden sm:flex items-center gap-1 bg-muted/30 p-0.5 rounded-full border border-border/40">
                <ThemeToggle />
                <LanguageSwitcher />
              </div>

              <div className="flex items-center ml-1 border-l border-border/50 pl-2">
                {isAuthenticated ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="relative h-9 w-9 rounded-full overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all p-0"
                      >
                        <Avatar className="h-9 w-9">
                          <AvatarImage
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
                            alt={user?.name}
                          />
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {user?.name?.charAt(0) || "U"}
                          </AvatarFallback>
                        </Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 rounded-2xl p-2" align="end" forceMount>
                      <DropdownMenuLabel className="font-normal px-2 py-1.5">
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-semibold leading-none text-foreground">
                            {user?.name}
                          </p>
                          <p className="text-xs leading-none text-muted-foreground">
                            {user?.email}
                          </p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator className="my-1.5" />
                      <DropdownMenuItem
                        onClick={() => navigate("/dashboard")}
                        className="cursor-pointer rounded-xl transition-colors"
                      >
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span className="font-medium">Dashboard</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={logout}
                        className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer rounded-xl transition-colors"
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        <span className="font-medium">Log out</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button
                    onClick={() => navigate("/login")}
                    variant="default"
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-5 font-semibold shadow-sm transition-transform hover:scale-105 active:scale-95"
                  >
                    Log in
                  </Button>
                )}
              </div>
            </div>
          </div>
        </header>
      </div>
    </>
  );
};

export default Header;
