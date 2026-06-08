import type {
  FilterPreset,
  PresetConfig,
  FilterOption,
  ResolvedFilterConfig,
  RangeFilter,
  BooleanFilter,
  DateRangeFilter,
} from "./types";

type TranslationFn = (key: string) => string;

export const getDefaultSortOptions = (t: TranslationFn): FilterOption[] => [
  { value: "newest", label: t("sort.newest") },
  { value: "oldest", label: t("sort.oldest") },
  { value: "a-z", label: t("sort.az") },
  { value: "z-a", label: t("sort.za") },
  { value: "popular", label: t("sort.popular") },
];

export const getPresetConfig = (preset: FilterPreset, t: TranslationFn): PresetConfig => {
  const configs: Record<FilterPreset, PresetConfig> = {
    guides: {
      sortOptions: [
        { value: "newest", label: t("sort.newest") },
        { value: "a-z", label: t("sort.az") },
        { value: "z-a", label: t("sort.za") },
      ],
    },

    trainings: {
      sortOptions: [
        { value: "newest", label: t("sort.newest") },
        { value: "a-z", label: t("sort.az") },
        { value: "day-asc", label: t("sort.dayAsc") || "Day ↑" },
        { value: "day-desc", label: t("sort.dayDesc") || "Day ↓" },
      ],
    },

    quizzes: {
      sortOptions: [
        { value: "newest", label: t("sort.newest") },
        { value: "a-z", label: t("sort.az") },
        { value: "difficulty-asc", label: t("quiz.sortDifficultyAsc") },
        { value: "difficulty-desc", label: t("quiz.sortDifficultyDesc") },
      ],
      types: [
        { value: "Easy", label: t("difficulty.easy") },
        { value: "Medium", label: t("difficulty.medium") },
        { value: "Hard", label: t("difficulty.hard") },
      ],
    },

    default: {
      sortOptions: getDefaultSortOptions(t),
    },
  };

  return configs[preset] || configs.default;
};

export interface CustomFilterConfig {
  sortOptions?: FilterOption[];
  rarities?: FilterOption[];
  statuses?: FilterOption[];
  types?: FilterOption[];
  rangeFilters?: RangeFilter[];
  booleanFilters?: BooleanFilter[];
  dateRangeFilter?: DateRangeFilter;
  defaultSort?: string;
}

export const mergeConfigs = (
  presetConfig: PresetConfig,
  customConfig?: CustomFilterConfig,
): ResolvedFilterConfig => {
  // Start with preset values, use custom values if provided
  const sortOptions = customConfig?.sortOptions ?? presetConfig.sortOptions;
  const rarities = customConfig?.rarities ?? presetConfig.rarities ?? [];
  const statuses = customConfig?.statuses ?? presetConfig.statuses ?? [];
  const types = customConfig?.types ?? presetConfig.types ?? [];
  const rangeFilters = customConfig?.rangeFilters ?? presetConfig.rangeFilters ?? [];
  const booleanFilters = customConfig?.booleanFilters ?? presetConfig.booleanFilters ?? [];
  const dateRangeFilter = customConfig?.dateRangeFilter ?? presetConfig.dateRangeFilter ?? null;

  // Determine if there are advanced filters
  const hasAdvancedFilters =
    rangeFilters.length > 0 || booleanFilters.length > 0 || dateRangeFilter !== null;

  return {
    sortOptions,
    rarities,
    statuses,
    types,
    rangeFilters,
    booleanFilters,
    dateRangeFilter,
    hasAdvancedFilters,
  };
};

export const getResolvedConfig = (
  preset: FilterPreset,
  t: TranslationFn,
  customConfig?: CustomFilterConfig,
): ResolvedFilterConfig => {
  const presetConfig = getPresetConfig(preset, t);
  return mergeConfigs(presetConfig, customConfig);
};
