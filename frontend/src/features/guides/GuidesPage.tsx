import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/shared/layouts";
import {
  Breadcrumb,
  ResponsiveContainer,
  DatasetImage,
  UnifiedFilterUI,
  PageLoadingState,
} from "@/shared/components";
import { Card, CardContent, CardDescription, CardHeader } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { ChevronRight, GraduationCap, HelpCircle } from "lucide-react";
import { useGuides, useTrainings } from "@/content/hooks";
import type { Guide } from "@/content";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { getLocalizedValue } from "@/lib/localization";
import { matchesGuide } from "@/lib/services/search.service";
import type { LanguageCode } from "@/lib/localization";
import { useTranslation } from "@/shared/hooks/useTranslation";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import {
  useUnifiedFilter,
  createFilterOptionsFromPageConfig,
  type SerializeFilterKey,
} from "@/shared/hooks/useUnifiedFilter";

const GuidesPage = () => {
  const { currentLanguage } = useLanguage();
  const { t } = useTranslation();
  const { data: guides = [], isLoading: loading, error, refetch } = useGuides();
  const { data: trainings = [] } = useTrainings();

  useDocumentTitle(t("guides.title"));

  const publishedTrainings = trainings
    .filter((t) => t.status === "published")
    .sort((a, b) => a.day - b.day);

  const pageFilterConfig = useMemo(
    () => ({
      search: { placeholder: "guides.searchPlaceholder" },
      filters: [],
      sort: {
        options: [
          { value: "newest", label: t("sort.newest") },
          { value: "a-z", label: t("sort.az") },
          { value: "z-a", label: t("sort.za") },
        ],
        default: "newest",
      },
      enabledFilters: ["search", "sort"] as SerializeFilterKey[],
    }),
    [t],
  );

  const customSearchFn = useMemo(() => {
    return (item: Guide, searchTerm: string): boolean => {
      if (!searchTerm || searchTerm.trim() === "") return true;
      return matchesGuide(item, searchTerm, currentLanguage as LanguageCode);
    };
  }, [currentLanguage]);

  const customSortFunctions = useMemo(() => {
    return {
      newest: () => 0,
      "a-z": (a: Guide, b: Guide) =>
        getLocalizedValue(a.localizedTitle, currentLanguage).localeCompare(
          getLocalizedValue(b.localizedTitle, currentLanguage),
        ),
      "z-a": (a: Guide, b: Guide) =>
        getLocalizedValue(b.localizedTitle, currentLanguage).localeCompare(
          getLocalizedValue(a.localizedTitle, currentLanguage),
        ),
    };
  }, [currentLanguage]);

  const filterOptions = useMemo(
    () =>
      createFilterOptionsFromPageConfig(pageFilterConfig, {
        preset: "guides",
        data: guides,
        customSearchFn,
        customSortFunctions,
      }),
    [pageFilterConfig, guides, customSearchFn, customSortFunctions],
  );

  const {
    state,
    handlers,
    filteredData: filteredGuides,
    activeFilterCount,
    config,
  } = useUnifiedFilter<Guide>(filterOptions);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
          <ResponsiveContainer>
            <PageLoadingState variant="list" itemCount={6} />
          </ResponsiveContainer>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
          <ResponsiveContainer>
            <div className="py-16">
              <Alert variant="destructive">
                <AlertDescription>
                  {t("guides.error")}: {error.message}
                </AlertDescription>
              </Alert>
              <div className="text-center mt-4">
                <Button onClick={() => refetch()}>{t("guides.retry")}</Button>
              </div>
            </div>
          </ResponsiveContainer>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
        <ResponsiveContainer>
          <Breadcrumb items={[{ label: t("nav.guides") }]} />

          <div className="mb-6 sm:mb-8 animate-fade-in">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-2">
              {t("guides.title")}
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground">{t("guides.subtitle")}</p>
          </div>

          {/* Training Program Section */}
          {publishedTrainings.length > 0 && (
            <Card className="mb-8 border-primary/20 bg-linear-to-br from-primary/5 to-accent/5 shadow-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <GraduationCap className="h-6 w-6 text-primary" />
                    <div>
                      <h2 className="text-2xl font-bold text-foreground">{t("training.title")}</h2>
                      <p className="text-sm text-muted-foreground">
                        {t("training.structuredPath")}
                      </p>
                    </div>
                  </div>
                  <Link to="/trainings">
                    <Button variant="outline">{t("training.viewAll")}</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
                  {publishedTrainings.map((training) => (
                    <Link
                      key={training.id}
                      to={`/trainings/${training.unique_key}`}
                      className="w-[85vw] sm:w-[320px] md:w-[350px] shrink-0 snap-start"
                    >
                      <Card className="group cursor-pointer overflow-hidden border-border/50 bg-card transition-all duration-200 hover:-translate-y-0.5 h-full">
                        <div className="relative h-32 overflow-hidden">
                          <DatasetImage
                            src={training.image}
                            alt={getLocalizedValue(training.localizedTitle, currentLanguage)}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute top-2 left-2">
                            <Badge className="bg-primary text-primary-foreground font-bold">
                              {t("training.day", { day: training.day })}
                            </Badge>
                          </div>
                        </div>
                        <CardContent className="p-4">
                          <h3 className="font-bold text-foreground mb-1 line-clamp-1">
                            {getLocalizedValue(training.localizedTitle, currentLanguage)}
                          </h3>
                          <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                            {getLocalizedValue(training.localizedSummary, currentLanguage)}
                          </p>
                          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>{t("training.startDay", { day: training.day })}</span>
                            {(training.related_quiz_ids?.length ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-1 text-primary font-medium">
                                <HelpCircle className="h-3 w-3" />
                                {training.related_quiz_ids?.length} {t("training.practiceQuizzes")}
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <UnifiedFilterUI
            state={state}
            handlers={handlers}
            config={config}
            activeFilterCount={activeFilterCount}
            placeholder={t("guides.searchPlaceholder")}
            showResultCount={filteredGuides.length}
          />

          {/* Card grid: 1 col mobile, 2 col desktop */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredGuides.map((guide) => {
              return (
                <Link key={guide.id} to={`/guides/${guide.unique_key}`}>
                  <Card className="group cursor-pointer overflow-hidden border-border/50 bg-card shadow-card hover:shadow-hover transition-all duration-200 hover:-translate-y-0.5 h-full">
                    <div className="relative h-48 overflow-hidden">
                      <DatasetImage
                        src={guide.image}
                        alt={guide.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent" />

                      <div className="absolute top-3 left-3 flex gap-2">
                        <Badge
                          variant="outline"
                          className="bg-background/90 text-foreground border-0"
                        >
                          {guide.read_time}
                        </Badge>
                      </div>

                      <div className="absolute bottom-3 left-3 right-3">
                        <h3 className="text-lg font-bold text-white drop-shadow-lg flex-1">
                          {getLocalizedValue(guide.localizedTitle, currentLanguage)}
                        </h3>
                      </div>
                    </div>

                    <CardHeader>
                      <CardDescription className="text-sm text-muted-foreground">
                        {getLocalizedValue(guide.localizedSummary, currentLanguage)}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <Button className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        {t("guides.read")}
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          {filteredGuides.length === 0 && (
            <div className="text-center py-12 sm:py-16">
              <p className="text-base sm:text-lg text-muted-foreground">{t("guides.noResults")}</p>
            </div>
          )}
        </ResponsiveContainer>
      </main>
    </div>
  );
};

export default GuidesPage;
