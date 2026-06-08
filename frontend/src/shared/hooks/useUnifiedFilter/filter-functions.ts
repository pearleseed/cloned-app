export type FilterFn<T> = (item: T) => boolean;

export type FieldAccessor<T, R> = keyof T | ((item: T) => R);

function getFieldValue<T, R>(item: T, accessor: FieldAccessor<T, R>): R {
  if (typeof accessor === "function") {
    return accessor(item);
  }
  return item[accessor] as unknown as R;
}

export function createSearchFilter<T>(
  fields: FieldAccessor<T, string>[],
  customFn?: (item: T, searchTerm: string) => boolean,
): (searchTerm: string) => FilterFn<T> {
  return (searchTerm: string): FilterFn<T> => {
    // Empty search matches everything
    if (!searchTerm || searchTerm.trim() === "") {
      return () => true;
    }

    const normalizedSearch = searchTerm.toLowerCase().trim();

    // Use custom function if provided
    if (customFn) {
      return (item: T) => customFn(item, normalizedSearch);
    }

    // Default: match against any of the specified fields
    return (item: T) => {
      return fields.some((field) => {
        const value = getFieldValue(item, field);
        if (value == null) return false;
        return String(value).toLowerCase().includes(normalizedSearch);
      });
    };
  };
}

export function createFieldFilter<T>(field: FieldAccessor<T, string>, value: string): FilterFn<T> {
  // "All" matches everything
  if (!value || value === "All") {
    return () => true;
  }

  return (item: T) => {
    const fieldValue = getFieldValue(item, field);
    if (fieldValue == null) return false;
    return String(fieldValue) === value;
  };
}

export function createRangeFilter<T>(
  field: FieldAccessor<T, number>,
  range: [number, number],
): FilterFn<T> {
  const [min, max] = range;

  return (item: T) => {
    const value = getFieldValue(item, field);
    if (value == null || typeof value !== "number") return false;
    return value >= min && value <= max;
  };
}

export function createDateRangeFilter<T>(
  field: FieldAccessor<T, string | Date>,
  dateRange: { start: string; end: string },
): FilterFn<T> {
  const startDate = dateRange.start ? new Date(dateRange.start) : null;
  const endDate = dateRange.end ? new Date(dateRange.end) : null;

  // If both dates are invalid, match everything
  if (!startDate && !endDate) {
    return () => true;
  }

  return (item: T) => {
    const value = getFieldValue(item, field);
    if (value == null) return false;

    const itemDate = value instanceof Date ? value : new Date(String(value));
    if (isNaN(itemDate.getTime())) return false;

    // Check start bound
    if (startDate && !isNaN(startDate.getTime()) && itemDate < startDate) {
      return false;
    }

    // Check end bound
    if (endDate && !isNaN(endDate.getTime()) && itemDate > endDate) {
      return false;
    }

    return true;
  };
}

export function createBooleanFilter<T>(
  field: FieldAccessor<T, boolean>,
  value: boolean,
): FilterFn<T> {
  // If value is false, don't filter (show all)
  if (!value) {
    return () => true;
  }

  return (item: T) => {
    const fieldValue = getFieldValue(item, field);
    return fieldValue === true;
  };
}

export function composeFilters<T>(filters: FilterFn<T>[]): FilterFn<T> {
  // No filters means everything passes
  if (!filters || filters.length === 0) {
    return () => true;
  }

  // Single filter, return it directly
  if (filters.length === 1) {
    return filters[0];
  }

  // Multiple filters: item must pass all
  return (item: T) => filters.every((filter) => filter(item));
}
