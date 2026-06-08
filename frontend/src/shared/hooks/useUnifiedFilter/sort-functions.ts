export type SortFn<T> = (a: T, b: T) => number;

export type FieldAccessor<T, R> = keyof T | ((item: T) => R);

function getFieldValue<T, R>(item: T, accessor: FieldAccessor<T, R>): R {
  if (typeof accessor === "function") {
    return accessor(item);
  }
  return item[accessor] as unknown as R;
}

export type DefaultSortKey = "newest" | "oldest" | "a-z" | "z-a" | "popular";

export interface SortConfig<T> {
  dateField?: FieldAccessor<T, string | Date | number>;
  nameField?: FieldAccessor<T, string>;
  popularityField?: FieldAccessor<T, number>;
}

export function createSortFunction<T>(
  sortKey: string,
  config?: SortConfig<T>,
  customFns?: Record<string, SortFn<T>>,
): SortFn<T> {
  // Check for custom sort function first
  if (customFns && customFns[sortKey]) {
    return customFns[sortKey];
  }

  // Default field accessors
  const dateField = config?.dateField ?? ("createdAt" as keyof T);
  const nameField = config?.nameField ?? ("name" as keyof T);
  const popularityField = config?.popularityField ?? ("popularity" as keyof T);

  switch (sortKey) {
    case "newest":
      return createDateSort(dateField, "desc");

    case "oldest":
      return createDateSort(dateField, "asc");

    case "a-z":
      return createAlphaSort(nameField, "asc");

    case "z-a":
      return createAlphaSort(nameField, "desc");

    case "popular":
      return createNumericSort(popularityField, "desc");

    default:
      // For unknown sort keys, return a no-op sort (maintains original order)
      return () => 0;
  }
}

export function createDateSort<T>(
  field: FieldAccessor<T, string | Date | number>,
  direction: "asc" | "desc" = "desc",
): SortFn<T> {
  return (a: T, b: T): number => {
    const aValue = getFieldValue(a, field);
    const bValue = getFieldValue(b, field);

    const aDate = toTimestamp(aValue);
    const bDate = toTimestamp(bValue);

    // Handle null/invalid dates - push them to the end
    if (aDate === null && bDate === null) return 0;
    if (aDate === null) return 1;
    if (bDate === null) return -1;

    const diff = aDate - bDate;
    return direction === "desc" ? -diff : diff;
  };
}

export function createAlphaSort<T>(
  field: FieldAccessor<T, string>,
  direction: "asc" | "desc" = "asc",
): SortFn<T> {
  return (a: T, b: T): number => {
    const aValue = getFieldValue(a, field);
    const bValue = getFieldValue(b, field);

    const aStr = normalizeString(aValue);
    const bStr = normalizeString(bValue);

    // Handle empty strings - push them to the end
    if (!aStr && !bStr) return 0;
    if (!aStr) return 1;
    if (!bStr) return -1;

    const comparison = aStr.localeCompare(bStr, undefined, {
      sensitivity: "base",
    });
    return direction === "desc" ? -comparison : comparison;
  };
}

export function createNumericSort<T>(
  field: FieldAccessor<T, number>,
  direction: "asc" | "desc" = "desc",
): SortFn<T> {
  return (a: T, b: T): number => {
    const aValue = getFieldValue(a, field);
    const bValue = getFieldValue(b, field);

    const aNum = toNumber(aValue);
    const bNum = toNumber(bValue);

    // Handle null/NaN values - push them to the end
    if (aNum === null && bNum === null) return 0;
    if (aNum === null) return 1;
    if (bNum === null) return -1;

    const diff = aNum - bNum;
    return direction === "desc" ? -diff : diff;
  };
}

export function composeSorts<T>(sortFns: SortFn<T>[]): SortFn<T> {
  if (!sortFns || sortFns.length === 0) {
    return () => 0;
  }

  if (sortFns.length === 1) {
    return sortFns[0];
  }

  return (a: T, b: T): number => {
    for (const sortFn of sortFns) {
      const result = sortFn(a, b);
      if (result !== 0) {
        return result;
      }
    }
    return 0;
  };
}

function toTimestamp(value: unknown): number | null {
  if (value == null) return null;

  if (typeof value === "number") {
    return isNaN(value) ? null : value;
  }

  if (value instanceof Date) {
    const time = value.getTime();
    return isNaN(time) ? null : time;
  }

  if (typeof value === "string") {
    const date = new Date(value);
    const time = date.getTime();
    return isNaN(time) ? null : time;
  }

  return null;
}

function normalizeString(value: unknown): string {
  if (value == null) return "";
  return String(value).trim().toLowerCase();
}

function toNumber(value: unknown): number | null {
  if (value == null) return null;

  if (typeof value === "number") {
    return isNaN(value) ? null : value;
  }

  const num = Number(value);
  return isNaN(num) ? null : num;
}
