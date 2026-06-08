import type { ReactNode } from "react";

export interface FilterOption {
  value: string;
  label: string;
  icon?: ReactNode;
  count?: number;
}

export interface RangeFilter {
  key: string;
  label: string;
  min: number;
  max: number;
  step?: number;
}

export interface DateRangeFilter {
  key: string;
  label: string;
}

export interface BooleanFilter {
  key: string;
  label: string;
}

export interface UnifiedFilterState {
  search: string;
  sort: string;
  rarity: string;
  status: string;
  type: string;
  dateRange: { start: string; end: string } | null;
  statRanges: Record<string, [number, number]>;
  booleanFilters: Record<string, boolean>;
}

export const DEFAULT_FILTER_STATE: UnifiedFilterState = {
  search: "",
  sort: "newest",
  rarity: "All",
  status: "All",
  type: "All",
  dateRange: null,
  statRanges: {},
  booleanFilters: {},
};

export type FilterPreset = "guides" | "quizzes" | "trainings" | "default";

export interface PresetConfig {
  sortOptions: FilterOption[];
  rarities?: FilterOption[];
  statuses?: FilterOption[];
  types?: FilterOption[];
  rangeFilters?: RangeFilter[];
  booleanFilters?: BooleanFilter[];
  dateRangeFilter?: DateRangeFilter;
  defaultSort?: string;
}

export interface ConfigOverrides {
  sortOptions?: FilterOption[];
  rarities?: FilterOption[];
  statuses?: FilterOption[];
  types?: FilterOption[];
  rangeFilters?: RangeFilter[];
  booleanFilters?: BooleanFilter[];
  dateRangeFilter?: DateRangeFilter;
  defaultSort?: string;
}

export interface ResolvedFilterConfig {
  sortOptions: FilterOption[];
  rarities: FilterOption[];
  statuses: FilterOption[];
  types: FilterOption[];
  rangeFilters: RangeFilter[];
  booleanFilters: BooleanFilter[];
  dateRangeFilter: DateRangeFilter | null;
  hasAdvancedFilters: boolean;
}

export interface UseUnifiedFilterOptions<T> {
  preset: FilterPreset;

  data: T[];

  searchFields?: (keyof T | ((item: T) => string))[];

  rarityField?: keyof T;

  statusField?: keyof T;

  typeField?: keyof T;

  dateField?: keyof T | { start: keyof T; end: keyof T };

  rangeFilterFields?: Partial<Record<string, keyof T | ((item: T) => number | null | undefined)>>;

  sortOptions?: FilterOption[];

  configOverrides?: Partial<ConfigOverrides>;

  customSortFunctions?: Record<string, (a: T, b: T) => number>;

  customFilterFn?: (item: T, state: UnifiedFilterState) => boolean;

  customSearchFn?: (item: T, searchTerm: string) => boolean;

  syncToUrl?: boolean;

  defaultSort?: string;

  enabledFilters?: readonly SerializeFilterKey[];
}

export type SerializeFilterKey =
  | "search"
  | "sort"
  | "rarity"
  | "status"
  | "type"
  | "dateRange"
  | "statRanges"
  | "booleanFilters";

export interface FilterHandlers {
  setSearch: (value: string) => void;
  setSort: (value: string) => void;
  setRarity: (value: string) => void;
  setStatus: (value: string) => void;
  setType: (value: string) => void;
  setDateRange: (value: { start: string; end: string } | null) => void;
  setStatRange: (key: string, value: [number, number]) => void;
  setBooleanFilter: (key: string, value: boolean) => void;
  clearFilters: () => void;
  clearFilter: (filterKey: keyof UnifiedFilterState, value?: string) => void;
}

export interface UseUnifiedFilterReturn<T> {
  state: UnifiedFilterState;

  handlers: FilterHandlers;

  filteredData: T[];

  activeFilterCount: number;

  hasActiveFilters: boolean;

  config: ResolvedFilterConfig;
}
