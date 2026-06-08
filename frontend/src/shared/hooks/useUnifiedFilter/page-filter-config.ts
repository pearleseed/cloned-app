import type {
  FilterOption,
  FilterPreset,
  SerializeFilterKey,
  UseUnifiedFilterOptions,
} from "./types";

export type PageFilterType = "category" | "rarity" | "status" | "type" | "tags";

export interface PageFilterDef<T> {
  type: PageFilterType;
  field: keyof T | ((item: T) => string[]);
  options: FilterOption[];
}

export interface PageFilterConfig<T> {
  search?: {
    placeholder?: string;
  };

  filters?: PageFilterDef<T>[];

  sort?: {
    options: FilterOption[];
    default?: string;
  };

  enabledFilters?: readonly SerializeFilterKey[];
}

export function createFilterOptionsFromPageConfig<T>(
  config: PageFilterConfig<T>,
  base: Pick<UseUnifiedFilterOptions<T>, "preset" | "data"> &
    Partial<
      Omit<
        UseUnifiedFilterOptions<T>,
        | "preset"
        | "data"
        | "rarityField"
        | "statusField"
        | "typeField"
        | "sortOptions"
        | "defaultSort"
        | "enabledFilters"
        | "configOverrides"
      >
    >,
): UseUnifiedFilterOptions<T> {
  const filters = config.filters ?? [];
  const rarityFilter = filters.find((f) => f.type === "rarity");
  const statusFilter = filters.find((f) => f.type === "status");
  const typeFilter = filters.find((f) => f.type === "type");

  const configOverrides: UseUnifiedFilterOptions<T>["configOverrides"] = {};
  configOverrides.rarities = rarityFilter ? rarityFilter.options : [];
  configOverrides.statuses = statusFilter ? statusFilter.options : [];
  configOverrides.types = typeFilter ? typeFilter.options : [];
  if (config.sort) {
    configOverrides.sortOptions = config.sort.options;
    configOverrides.defaultSort = config.sort.default;
  }

  return {
    ...base,
    preset: base.preset ?? ("default" as FilterPreset),
    rarityField: rarityFilter?.field as keyof T | undefined,
    statusField: statusFilter?.field as keyof T | undefined,
    typeField: typeFilter?.field as keyof T | undefined,
    sortOptions: config.sort?.options,
    defaultSort: config.sort?.default,
    enabledFilters: config.enabledFilters,
    configOverrides: Object.keys(configOverrides).length > 0 ? configOverrides : undefined,
  };
}
