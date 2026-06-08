export { useUnifiedFilter, default } from "./useUnifiedFilter";

export {
  // Filter option types
  type FilterOption,
  type RangeFilter,
  type DateRangeFilter,
  type BooleanFilter,

  // State types
  type UnifiedFilterState,
  DEFAULT_FILTER_STATE,

  // Preset types
  type FilterPreset,
  type PresetConfig,

  // Configuration types
  type ResolvedFilterConfig,

  // Hook types
  type UseUnifiedFilterOptions,
  type FilterHandlers,
  type UseUnifiedFilterReturn,
  type ConfigOverrides,
  type SerializeFilterKey,
} from "./types";

export { serializeFilterState, deserializeFilterState, mergeWithDefaults } from "./url-utils";

export {
  type FilterFn,
  type FieldAccessor,
  createSearchFilter,
  createFieldFilter,
  createRangeFilter,
  createDateRangeFilter,
  createBooleanFilter,
  composeFilters,
} from "./filter-functions";

export {
  type SortFn,
  type DefaultSortKey,
  type SortConfig,
  createSortFunction,
  createDateSort,
  createAlphaSort,
  createNumericSort,
  composeSorts,
} from "./sort-functions";

export {
  type CustomFilterConfig,
  getDefaultSortOptions,
  getPresetConfig,
  mergeConfigs,
  getResolvedConfig,
} from "./presets";

export {
  type PageFilterConfig,
  type PageFilterDef,
  type PageFilterType,
  createFilterOptionsFromPageConfig,
} from "./page-filter-config";
