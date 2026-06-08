import { useState } from "react";
import { Search, Filter, SortAsc, X, Sliders, Calendar, Star, Clock } from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Slider } from "@/shared/components/ui/slider";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Label } from "@/shared/components/ui/label";
import { DateRangePicker } from "@/shared/components/ui/date-range-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { useTranslation } from "@/shared/hooks/useTranslation";
import { cn } from "@/lib/utils";
import type {
  UnifiedFilterState,
  FilterHandlers,
  ResolvedFilterConfig,
} from "@/shared/hooks/useUnifiedFilter/types";

export interface UnifiedFilterUIProps {
  state: UnifiedFilterState;
  handlers: FilterHandlers;
  config: ResolvedFilterConfig;
  activeFilterCount: number;
  placeholder?: string;
  showResultCount?: number;
  compactMode?: boolean;
  className?: string;
}

export const UnifiedFilterUI = ({
  state,
  handlers,
  config,
  activeFilterCount,
  placeholder,
  className,
}: UnifiedFilterUIProps) => {
  const { t } = useTranslation();
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const effectivePlaceholder = placeholder || t("search.placeholder");
  const hasActiveFilters = activeFilterCount > 0;

  // ============ Render Filter Controls ============
  const renderFilterControls = () => (
    <div className="flex flex-wrap gap-2">
      {/* Rarity Filter */}
      {config.rarities.length > 0 && (
        <Select value={state.rarity} onValueChange={handlers.setRarity}>
          <SelectTrigger className="h-10 w-[130px] bg-card border-border/50">
            <Star className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder={t("filter.rarity")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("filter.allRarities")}</SelectItem>
            {config.rarities.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Status Filter */}
      {config.statuses.length > 0 && (
        <Select value={state.status} onValueChange={handlers.setStatus}>
          <SelectTrigger className="h-10 w-[140px] bg-card border-border/50">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder={t("filter.status")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("filter.allStatuses")}</SelectItem>
            {config.statuses.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Type Filter */}
      {config.types.length > 0 && (
        <Select value={state.type} onValueChange={handlers.setType}>
          <SelectTrigger className="h-10 w-[140px] bg-card border-border/50">
            <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder={t("filter.type")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("filter.allTypes")}</SelectItem>
            {config.types.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );

  // ============ Render Advanced Filters (Stats & Boolean only) ============
  const renderAdvancedFilters = () => {
    const hasRangeOrBoolean = config.rangeFilters.length > 0 || config.booleanFilters.length > 0;
    if (!hasRangeOrBoolean) return null;

    return (
      <div className="space-y-4 pt-4 border-t border-border/50">
        {/* Range Filters (Stats) */}
        {config.rangeFilters.map((filter) => (
          <div key={filter.key} className="space-y-2">
            <div className="flex justify-between items-center">
              <Label className="text-sm font-medium">{filter.label}</Label>
              <span className="text-xs text-muted-foreground">
                {state.statRanges[filter.key]?.[0] ?? filter.min} -{" "}
                {state.statRanges[filter.key]?.[1] ?? filter.max}
              </span>
            </div>
            <Slider
              value={state.statRanges[filter.key] || [filter.min, filter.max]}
              min={filter.min}
              max={filter.max}
              step={filter.step || 1}
              onValueChange={(value) =>
                handlers.setStatRange(filter.key, value as [number, number])
              }
              className="py-2"
            />
          </div>
        ))}

        {/* Boolean Filters */}
        {config.booleanFilters.length > 0 && (
          <div className="space-y-2">
            {config.booleanFilters.map((filter) => (
              <div key={filter.key} className="flex items-center space-x-2">
                <Checkbox
                  id={filter.key}
                  checked={state.booleanFilters[filter.key] || false}
                  onCheckedChange={(checked) =>
                    handlers.setBooleanFilter(filter.key, checked as boolean)
                  }
                />
                <Label htmlFor={filter.key} className="text-sm cursor-pointer">
                  {filter.label}
                </Label>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ============ Render Active Filters ============
  const renderActiveFilters = () => (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-sm text-muted-foreground">{t("filter.activeFilters")}</span>

      {state.search && (
        <Badge variant="secondary" className="gap-1">
          {t("filter.searchLabel")} "{state.search}"
          <X
            className="h-3 w-3 cursor-pointer hover:text-destructive"
            onClick={() => handlers.clearFilter("search")}
          />
        </Badge>
      )}

      {state.rarity !== "All" && (
        <Badge variant="secondary" className="gap-1 bg-primary/20">
          {config.rarities.find((r) => r.value === state.rarity)?.label || state.rarity}
          <X
            className="h-3 w-3 cursor-pointer hover:text-destructive"
            onClick={() => handlers.clearFilter("rarity")}
          />
        </Badge>
      )}

      {state.status !== "All" && (
        <Badge variant="secondary" className="gap-1 bg-accent/20">
          {config.statuses.find((s) => s.value === state.status)?.label || state.status}
          <X
            className="h-3 w-3 cursor-pointer hover:text-destructive"
            onClick={() => handlers.clearFilter("status")}
          />
        </Badge>
      )}

      {state.type !== "All" && (
        <Badge variant="secondary" className="gap-1">
          {config.types.find((t) => t.value === state.type)?.label || state.type}
          <X
            className="h-3 w-3 cursor-pointer hover:text-destructive"
            onClick={() => handlers.clearFilter("type")}
          />
        </Badge>
      )}

      {state.dateRange && (state.dateRange.start || state.dateRange.end) && (
        <Badge variant="secondary" className="gap-1">
          <Calendar className="h-3 w-3" />
          {state.dateRange.start || "..."} - {state.dateRange.end || "..."}
          <X
            className="h-3 w-3 cursor-pointer hover:text-destructive"
            onClick={() => handlers.clearFilter("dateRange")}
          />
        </Badge>
      )}

      {/* Stat Range Filters */}
      {Object.entries(state.statRanges).map(([key, range]) => {
        const rangeConfig = config.rangeFilters.find((rf) => rf.key === key);
        if (!rangeConfig) return null;
        return (
          <Badge key={key} variant="secondary" className="gap-1">
            {rangeConfig.label}: {range[0]} - {range[1]}
            <X
              className="h-3 w-3 cursor-pointer hover:text-destructive"
              onClick={() => handlers.clearFilter("statRanges", key)}
            />
          </Badge>
        );
      })}

      {/* Boolean Filters */}
      {Object.entries(state.booleanFilters)
        .filter(([, value]) => value)
        .map(([key]) => {
          const boolConfig = config.booleanFilters.find((bf) => bf.key === key);
          if (!boolConfig) return null;
          return (
            <Badge key={key} variant="secondary" className="gap-1">
              {boolConfig.label}
              <X
                className="h-3 w-3 cursor-pointer hover:text-destructive"
                onClick={() => handlers.clearFilter("booleanFilters", key)}
              />
            </Badge>
          );
        })}

      <Button
        variant="ghost"
        size="sm"
        onClick={handlers.clearFilters}
        className="h-6 px-2 text-xs hover:text-destructive"
      >
        {t("filter.clearAll")}
      </Button>
    </div>
  );

  // ============ Main Render ============
  return (
    <div className={cn("space-y-4 mb-6", className)}>
      {/* Main Filter Row */}
      <div className="flex flex-col lg:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={effectivePlaceholder}
            value={state.search}
            onChange={(e) => handlers.setSearch(e.target.value)}
            className="pl-10 h-11 bg-card border-border/50"
          />
          {state.search && (
            <button
              onClick={() => handlers.clearFilter("search")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          {renderFilterControls()}

          {/* Date Range Picker - Standalone */}
          {config.dateRangeFilter && (
            <DateRangePicker
              value={state.dateRange || undefined}
              onChange={handlers.setDateRange}
              onClear={() => handlers.clearFilter("dateRange")}
            />
          )}

          {/* Sort */}
          <Select value={state.sort} onValueChange={handlers.setSort}>
            <SelectTrigger className="w-[150px] h-10 bg-card border-border/50">
              <SortAsc className="h-4 w-4 mr-2" />
              <SelectValue placeholder={t("filter.sortBy")} />
            </SelectTrigger>
            <SelectContent>
              {config.sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Advanced Filters Toggle - Only show if there are range or boolean filters */}
          {(config.rangeFilters.length > 0 || config.booleanFilters.length > 0) && (
            <Popover open={advancedOpen} onOpenChange={setAdvancedOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="h-10 bg-card border-border/50">
                  <Sliders className="h-4 w-4 mr-2" />
                  {t("filter.advanced")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-96" align="end">
                <div className="space-y-4">
                  <h4 className="font-medium">{t("filter.advancedFilters")}</h4>
                  {renderAdvancedFilters()}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      {/* Result Count */}
      {/* {showResultCount !== undefined && (
        <div className="text-sm text-muted-foreground">
          {t('filter.resultsCount').replace('{count}', showResultCount.toString())}
        </div>
      )} */}

      {/* Active Filters Display */}
      {hasActiveFilters && renderActiveFilters()}
    </div>
  );
};

export default UnifiedFilterUI;
