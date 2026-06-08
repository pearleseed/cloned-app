import { useState, useCallback, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  type UnifiedFilterState,
  type UseUnifiedFilterOptions,
  type UseUnifiedFilterReturn,
  type FilterHandlers,
  type ResolvedFilterConfig,
  DEFAULT_FILTER_STATE,
  type SerializeFilterKey,
} from "./types";
import {
  serializeFilterState,
  deserializeFilterState,
  mergeWithDefaults,
  URL_KEYS,
} from "./url-utils";
import {
  createSearchFilter,
  createFieldFilter,
  createRangeFilter,
  createDateRangeFilter,
  createBooleanFilter,
  composeFilters,
  type FilterFn,
} from "./filter-functions";
import { createSortFunction, type SortConfig } from "./sort-functions";
import { getPresetConfig, mergeConfigs } from "./presets";
import { useTranslation } from "@/shared/hooks/useTranslation";

export function useUnifiedFilter<T>(
  options: UseUnifiedFilterOptions<T>,
): UseUnifiedFilterReturn<T> {
  const {
    preset,
    data,
    searchFields = [],
    rarityField,
    statusField,
    typeField,
    dateField,
    rangeFilterFields,
    sortOptions,
    configOverrides,
    customSortFunctions,
    customFilterFn,
    customSearchFn,
    syncToUrl = true,
    defaultSort,
    enabledFilters: explicitEnabledFilters,
  } = options;

  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Get resolved configuration from preset + custom options
  const config: ResolvedFilterConfig = useMemo(() => {
    const presetConfig = getPresetConfig(preset, t);
    return mergeConfigs(presetConfig, {
      sortOptions,
      defaultSort,
      ...configOverrides,
    });
  }, [preset, t, sortOptions, defaultSort, configOverrides]);

  // Compute which filter keys are enabled for this page (for URL trimming)
  const enabledFilterKeys = useMemo((): readonly SerializeFilterKey[] => {
    if (explicitEnabledFilters) return explicitEnabledFilters;

    const keys: SerializeFilterKey[] = ["search", "sort"];
    if (config.rarities.length > 0) keys.push("rarity");
    if (config.statuses.length > 0) keys.push("status");
    if (config.types.length > 0) keys.push("type");
    if (config.dateRangeFilter) keys.push("dateRange");
    if (config.rangeFilters.length > 0) keys.push("statRanges");
    if (config.booleanFilters.length > 0) keys.push("booleanFilters");
    return keys;
  }, [
    explicitEnabledFilters,
    config.rarities.length,
    config.statuses.length,
    config.types.length,
    config.dateRangeFilter,
    config.rangeFilters.length,
    config.booleanFilters.length,
  ]);

  // Determine the effective default sort
  const effectiveDefaultSort = defaultSort ?? config.sortOptions[0]?.value ?? "newest";

  // Create the effective default state with the correct default sort
  const effectiveDefaultState = useMemo(
    (): UnifiedFilterState => ({
      ...DEFAULT_FILTER_STATE,
      sort: effectiveDefaultSort,
    }),
    [effectiveDefaultSort],
  );

  // Initialize state from URL or defaults
  const [state, setState] = useState<UnifiedFilterState>(() => {
    let initial: UnifiedFilterState;
    if (syncToUrl) {
      const urlState = deserializeFilterState(searchParams);
      initial = mergeWithDefaults(urlState, effectiveDefaultState);
    } else {
      initial = effectiveDefaultState;
    }

    // Validate type parameter against allowed types config
    if (initial.type !== "All" && config.types.length > 0) {
      const isValidType = config.types.some((t) => t.value === initial.type);
      if (!isValidType) {
        initial.type = "All";
      }
    }

    // Validate rarity parameter against allowed rarities config
    if (initial.rarity !== "All" && config.rarities.length > 0) {
      const isValidRarity = config.rarities.some((r) => r.value === initial.rarity);
      if (!isValidRarity) {
        initial.rarity = "All";
      }
    }

    // Validate status parameter against allowed statuses config
    if (initial.status !== "All" && config.statuses.length > 0) {
      const isValidStatus = config.statuses.some((s) => s.value === initial.status);
      if (!isValidStatus) {
        initial.status = "All";
      }
    }

    return initial;
  });

  // Sync state to URL when it changes
  useEffect(() => {
    if (!syncToUrl) return;

    const filterParams = serializeFilterState(state, enabledFilterKeys);
    const currentParams = new URLSearchParams(searchParams);

    const nextParams = new URLSearchParams(currentParams);

    // Clear all filter keys that we manage
    for (const urlKey of Object.values(URL_KEYS)) {
      nextParams.delete(urlKey);
    }

    // Append newly populated filter keys
    for (const [key, value] of filterParams.entries()) {
      nextParams.set(key, value);
    }

    // Only update if params actually changed
    if (nextParams.toString() !== currentParams.toString()) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [state, syncToUrl, setSearchParams, searchParams, enabledFilterKeys]);

  // Sync URL search params back to state (e.g. on navigation or browser back/forward)
  useEffect(() => {
    if (!syncToUrl) return;

    const urlState = deserializeFilterState(searchParams);
    const mergedState = mergeWithDefaults(urlState, effectiveDefaultState);

    // Validate type parameter against allowed types config
    if (mergedState.type !== "All" && config.types.length > 0) {
      const isValidType = config.types.some((t) => t.value === mergedState.type);
      if (!isValidType) {
        mergedState.type = "All";
      }
    }

    // Validate rarity parameter against allowed rarities config
    if (mergedState.rarity !== "All" && config.rarities.length > 0) {
      const isValidRarity = config.rarities.some((r) => r.value === mergedState.rarity);
      if (!isValidRarity) {
        mergedState.rarity = "All";
      }
    }

    // Validate status parameter against allowed statuses config
    if (mergedState.status !== "All" && config.statuses.length > 0) {
      const isValidStatus = config.statuses.some((s) => s.value === mergedState.status);
      if (!isValidStatus) {
        mergedState.status = "All";
      }
    }

    // Compare mergedState with current state to avoid infinite loops
    const isDifferent = Object.keys(mergedState).some((key) => {
      const k = key as keyof UnifiedFilterState;
      if (k === "dateRange") {
        return JSON.stringify(mergedState.dateRange) !== JSON.stringify(state.dateRange);
      }
      if (k === "statRanges") {
        return JSON.stringify(mergedState.statRanges) !== JSON.stringify(state.statRanges);
      }
      if (k === "booleanFilters") {
        return JSON.stringify(mergedState.booleanFilters) !== JSON.stringify(state.booleanFilters);
      }
      return mergedState[k] !== state[k];
    });

    if (isDifferent) {
      setState(mergedState);
    }
  }, [
    searchParams,
    syncToUrl,
    effectiveDefaultState,
    config.types,
    config.rarities,
    config.statuses,
    state,
  ]);

  // ============ Handler Functions ============

  const setSearch = useCallback((value: string) => {
    setState((prev) => ({ ...prev, search: value }));
  }, []);

  const setSort = useCallback((value: string) => {
    setState((prev) => ({ ...prev, sort: value }));
  }, []);

  const setRarity = useCallback((value: string) => {
    setState((prev) => ({ ...prev, rarity: value }));
  }, []);

  const setStatus = useCallback((value: string) => {
    setState((prev) => ({ ...prev, status: value }));
  }, []);

  const setType = useCallback((value: string) => {
    setState((prev) => ({ ...prev, type: value }));
  }, []);

  const setDateRange = useCallback((value: { start: string; end: string } | null) => {
    setState((prev) => ({ ...prev, dateRange: value }));
  }, []);

  const setStatRange = useCallback((key: string, value: [number, number]) => {
    setState((prev) => ({
      ...prev,
      statRanges: { ...prev.statRanges, [key]: value },
    }));
  }, []);

  const setBooleanFilter = useCallback((key: string, value: boolean) => {
    setState((prev) => ({
      ...prev,
      booleanFilters: { ...prev.booleanFilters, [key]: value },
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setState(effectiveDefaultState);
  }, [effectiveDefaultState]);

  const clearFilter = useCallback(
    (filterKey: keyof UnifiedFilterState, value?: string) => {
      setState((prev) => {
        switch (filterKey) {
          case "search":
            return { ...prev, search: "" };

          case "sort":
            return { ...prev, sort: effectiveDefaultSort };
          case "rarity":
            return { ...prev, rarity: "All" };
          case "status":
            return { ...prev, status: "All" };
          case "type":
            return { ...prev, type: "All" };
          case "dateRange":
            return { ...prev, dateRange: null };
          case "statRanges":
            if (value) {
              const { [value]: _, ...rest } = prev.statRanges;
              return { ...prev, statRanges: rest };
            }
            return { ...prev, statRanges: {} };
          case "booleanFilters":
            if (value) {
              const { [value]: _, ...rest } = prev.booleanFilters;
              return { ...prev, booleanFilters: rest };
            }
            return { ...prev, booleanFilters: {} };
          default:
            return prev;
        }
      });
    },
    [effectiveDefaultSort],
  );

  // ============ Filtering Logic ============

  const filteredData = useMemo(() => {
    const filters: FilterFn<T>[] = [];

    // Search filter
    if (searchFields.length > 0 || customSearchFn) {
      const searchFilter = createSearchFilter(
        searchFields as ((item: T) => string)[],
        customSearchFn,
      );
      filters.push(searchFilter(state.search));
    }

    // Rarity filter
    if (rarityField && state.rarity !== "All") {
      filters.push(createFieldFilter(rarityField as keyof T, state.rarity));
    }

    // Status filter
    if (statusField && state.status !== "All") {
      filters.push(createFieldFilter(statusField as keyof T, state.status));
    }

    // Type filter
    if (typeField && state.type !== "All") {
      filters.push(createFieldFilter(typeField as keyof T, state.type));
    }

    // Date range filter
    if (dateField && state.dateRange) {
      const field = typeof dateField === "object" ? dateField.start : dateField;
      filters.push(createDateRangeFilter(field as keyof T, state.dateRange));
    }

    // Stat range filters
    for (const [key, range] of Object.entries(state.statRanges)) {
      const rangeConfig = config.rangeFilters.find((rf) => rf.key === key);
      if (rangeConfig) {
        const fieldAccessor =
          (rangeFilterFields?.[key] as ((item: T) => number) | keyof T | undefined) ??
          (key as keyof T);
        filters.push(createRangeFilter(fieldAccessor, range));
      }
    }

    // Boolean filters
    for (const [key, value] of Object.entries(state.booleanFilters)) {
      if (value) {
        filters.push(createBooleanFilter(key as keyof T, value));
      }
    }

    // Custom filter function
    if (customFilterFn) {
      filters.push((item: T) => customFilterFn(item, state));
    }

    // Apply all filters
    const composedFilter = composeFilters(filters);
    let result = data.filter(composedFilter);

    // Apply sorting
    const sortConfig: SortConfig<T> = {
      dateField: dateField
        ? ((typeof dateField === "object" ? dateField.start : dateField) as keyof T)
        : ("createdAt" as keyof T),
      nameField: (searchFields[0] as keyof T) ?? ("name" as keyof T),
    };

    const sortFn = createSortFunction(state.sort, sortConfig, customSortFunctions);
    result = [...result].sort(sortFn);

    return result;
  }, [
    data,
    state,
    searchFields,
    rarityField,
    statusField,
    typeField,
    dateField,
    rangeFilterFields,
    config.rangeFilters,
    customSearchFn,
    customFilterFn,
    customSortFunctions,
  ]);

  // ============ Computed Values ============

  const activeFilterCount = useMemo(() => {
    let count = 0;

    // Search
    if (state.search && state.search.trim() !== "") {
      count++;
    }

    // Sort (only count if different from default)
    if (state.sort && state.sort !== effectiveDefaultSort) {
      count++;
    }

    // Rarity
    if (state.rarity && state.rarity !== "All") {
      count++;
    }

    // Status
    if (state.status && state.status !== "All") {
      count++;
    }

    // Type
    if (state.type && state.type !== "All") {
      count++;
    }

    // Date range
    if (state.dateRange && (state.dateRange.start || state.dateRange.end)) {
      count++;
    }

    // Stat ranges
    count += Object.keys(state.statRanges).length;

    // Boolean filters (only count true values)
    count += Object.values(state.booleanFilters).filter(Boolean).length;

    return count;
  }, [state, effectiveDefaultSort]);

  const hasActiveFilters = activeFilterCount > 0;

  // ============ Handlers Object ============

  const handlers: FilterHandlers = useMemo(
    () => ({
      setSearch,
      setSort,
      setRarity,
      setStatus,
      setType,
      setDateRange,
      setStatRange,
      setBooleanFilter,
      clearFilters,
      clearFilter,
    }),
    [
      setSearch,
      setSort,
      setRarity,
      setStatus,
      setType,
      setDateRange,
      setStatRange,
      setBooleanFilter,
      clearFilters,
      clearFilter,
    ],
  );

  return {
    state,
    handlers,
    filteredData,
    activeFilterCount,
    hasActiveFilters,
    config,
  };
}

export default useUnifiedFilter;
