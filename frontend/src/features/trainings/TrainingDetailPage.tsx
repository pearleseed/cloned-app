import { useParams, Link, useLoaderData } from "react-router-dom";
import { useState } from "react";
import { Header } from "@/shared/layouts";
import {
  Breadcrumb,
  ResponsiveContainer,
  DatasetImage,
  MarkdownRenderer,
} from "@/shared/components";
import { ReadingProgress } from "@/shared/components/blocks/ReadingProgress";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { BookOpen, HelpCircle, ChevronLeft, ChevronRight, List } from "lucide-react";
import { useTrainingContent } from "@/content/hooks";
import type { Training, Guide, Quiz } from "@/content";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { getLocalizedValue } from "@/lib/localization";
import { useTranslation } from "@/shared/hooks/useTranslation";
import { useHashScrollOnLoad } from "@/shared/hooks/useHashScrollOnLoad";

const TrainingDetailPage = () => {
  const { unique_key } = useParams<{ unique_key: string }>();
  const { currentLanguage } = useLanguage();
  const { t } = useTranslation();
  const [activeSection, setActiveSection] = useState<string>("");

  const loaderData = useLoaderData() as {
    training: Training;
    trainings: Training[];
    relatedGuides: Guide[];
    relatedQuizzes: Quiz[];
  };

  const { training, trainings, relatedGuides, relatedQuizzes } = loaderData;

  const {
    rawContent,
    sections: markdownSections,
    isLoading: contentLoading,
  } = useTrainingContent(training?.content_ref);

  useHashScrollOnLoad({
    ready: !contentLoading && !!rawContent,
  });

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      setActiveSection(sectionId);
    }
  };

  if (!training) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
          <ResponsiveContainer>
            <div className="text-center py-16">
              <h1 className="text-2xl font-bold text-foreground mb-4">{t("training.notFound")}</h1>
              <Link to="/trainings">
                <Button>{t("training.backToTraining")}</Button>
              </Link>
            </div>
          </ResponsiveContainer>
        </main>
      </div>
    );
  }

  const currentIndex = trainings.findIndex((t) => t.unique_key === unique_key);
  const prevTraining = currentIndex > 0 ? trainings[currentIndex - 1] : null;
  const nextTraining = currentIndex < trainings.length - 1 ? trainings[currentIndex + 1] : null;

  const trainingTitle = getLocalizedValue(training.localizedTitle, currentLanguage);
  const trainingSummary = getLocalizedValue(training.localizedSummary, currentLanguage);

  return (
    <div className="min-h-screen bg-background">
      <ReadingProgress />
      <Header />

      <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
        <ResponsiveContainer>
          <Breadcrumb
            items={[
              { label: t("nav.guides"), href: "/guides" },
              { label: t("training.title"), href: "/trainings" },
              { label: trainingTitle },
            ]}
          />

          <article className="animate-fade-in">
            {/* Hero Banner */}
            <div className="relative aspect-21/9 rounded-xl sm:rounded-2xl overflow-hidden mb-6 sm:mb-8">
              <DatasetImage
                src={training.image}
                alt={trainingTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8">
                <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold text-white mb-2 sm:mb-4">
                  {trainingTitle}
                </h1>
                <p className="text-sm sm:text-lg text-white/90 max-w-3xl">{trainingSummary}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
              {/* Sidebar */}
              <aside className="lg:col-span-1 order-2 lg:order-1">
                <div className="lg:sticky lg:top-24 space-y-6">
                  {/* TOC */}
                  {markdownSections.length > 0 && (
                    <Card className="border-border/50 bg-card shadow-card">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <List className="h-5 w-5 text-primary" />
                          {t("guideDetail.tableOfContents")}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <nav className="space-y-1">
                          {/* Markdown sections only */}
                          {markdownSections
                            .filter((section) => section.level <= 2)
                            .map((section, index) => {
                              const sectionId = `section-${section.id}`;
                              return (
                                <button
                                  key={`md-${index}`}
                                  onClick={() => scrollToSection(sectionId)}
                                  className={`w-full text-left text-sm py-2 px-3 rounded-lg transition-colors ${
                                    section.level === 2 ? "pl-6" : ""
                                  } ${
                                    activeSection === sectionId
                                      ? "bg-primary/10 text-primary font-medium"
                                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                  }`}
                                >
                                  {section.title}
                                </button>
                              );
                            })}
                        </nav>
                      </CardContent>
                    </Card>
                  )}

                  {/* Related Guides */}
                  {relatedGuides.length > 0 && (
                    <Card className="border-border/50 bg-card shadow-card">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <BookOpen className="h-5 w-5 text-primary" />
                          {t("training.relatedGuides")}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0 space-y-2">
                        {relatedGuides.map((guide) => (
                          <Link
                            key={guide.id}
                            to={`/guides/${guide.unique_key}`}
                            className="block p-2 rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            <div className="text-sm font-medium text-foreground">
                              {getLocalizedValue(guide.localizedTitle, currentLanguage)}
                            </div>
                          </Link>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {/* Related Quizzes */}
                  {/* {relatedQuizzes.length > 0 && (
                    <Card className="border-primary/30 bg-primary/5 shadow-card ring-1 ring-primary/20">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <HelpCircle className="h-5 w-5 text-primary" />
                          {t("training.practiceQuizzes")}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Complete a quiz after reading to lock in what you learned.
                        </p>
                      </CardHeader>
                      <CardContent className="pt-0 space-y-2">
                        {relatedQuizzes.map((quiz) => (
                          <Link
                            key={quiz.id}
                            to={`/quizzes/${quiz.unique_key}`}
                            className="block p-3 rounded-lg border border-primary/20 bg-background hover:bg-primary/5 hover:border-primary/40 transition-colors"
                          >
                            <div className="text-sm font-semibold text-foreground">
                              {getLocalizedValue(quiz.name, currentLanguage)}
                            </div>
                            <div className="text-xs text-primary mt-1">
                              Start practice quiz
                            </div>
                          </Link>
                        ))}
                      </CardContent>
                    </Card>
                  )} */}
                </div>
              </aside>

              {/* Main Content */}
              <div className="lg:col-span-3 order-1 lg:order-2 space-y-6">
                <Card className="border-border/50 bg-card shadow-card pt-4">
                  <CardContent>
                    {contentLoading ? (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">{t("training.loadingContent")}</p>
                      </div>
                    ) : rawContent ? (
                      <MarkdownRenderer content={rawContent} />
                    ) : (
                      <p className="text-muted-foreground">{t("training.contentComingSoon")}</p>
                    )}
                  </CardContent>
                </Card>

                {relatedQuizzes.length > 0 && (
                  <Card className="border-primary/40 bg-linear-to-r from-primary/10 via-primary/5 to-background shadow-card">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-xl flex items-center gap-2">
                        <HelpCircle className="h-5 w-5 text-primary" />
                        {t("training.practiceQuizzes")}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Before moving to the next training, take a quick quiz to reinforce this
                        lesson.
                      </p>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex flex-col sm:flex-row gap-3">
                        {relatedQuizzes.map((quiz) => (
                          <Link key={quiz.id} to={`/quizzes/${quiz.unique_key}`} className="flex-1">
                            <Button className="w-full justify-between h-auto py-3">
                              <span className="truncate text-left">
                                {getLocalizedValue(quiz.name, currentLanguage)}
                              </span>
                              <ChevronRight className="h-4 w-4 shrink-0" />
                            </Button>
                          </Link>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Navigation */}
                <div className="grid grid-cols-2 gap-4">
                  {prevTraining ? (
                    <Link to={`/trainings/${prevTraining.unique_key}`}>
                      <Button
                        variant="outline"
                        className="w-full h-auto py-4 px-4 group hover:bg-accent hover:border-primary transition-all"
                      >
                        <div className="flex items-center gap-3 w-full">
                          <ChevronLeft className="h-5 w-5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
                          <div className="text-left flex-1 min-w-0">
                            <div className="font-semibold truncate">Day {prevTraining.day}</div>
                            <div className="text-xs text-muted-foreground truncate mt-0.5">
                              {getLocalizedValue(prevTraining.localizedTitle, currentLanguage)}
                            </div>
                          </div>
                        </div>
                      </Button>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {nextTraining ? (
                    <Link to={`/trainings/${nextTraining.unique_key}`}>
                      <Button
                        variant={relatedQuizzes.length > 0 ? "outline" : "default"}
                        className="w-full h-auto py-4 px-4 group hover:shadow-lg transition-all"
                      >
                        <div className="flex items-center gap-3 w-full">
                          <div className="text-right flex-1 min-w-0">
                            <div className="font-semibold truncate">Day {nextTraining.day}</div>
                            <div className="text-xs opacity-80 truncate mt-0.5">
                              {getLocalizedValue(nextTraining.localizedTitle, currentLanguage)}
                            </div>
                          </div>
                          <ChevronRight className="h-5 w-5 shrink-0 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </Button>
                    </Link>
                  ) : (
                    <div />
                  )}
                </div>
              </div>
            </div>
          </article>
        </ResponsiveContainer>
      </main>
    </div>
  );
};

export default TrainingDetailPage;
