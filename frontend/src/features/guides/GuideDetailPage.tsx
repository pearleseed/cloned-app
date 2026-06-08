import { useParams, Link, useLoaderData } from "react-router-dom";
import { useState, useMemo, lazy, Suspense } from "react";
import { Header } from "@/shared/layouts";
import {
  Breadcrumb,
  RelatedContent,
  ResponsiveContainer,
  DatasetImage,
  MarkdownRenderer,
} from "@/shared/components";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Clock, User, Calendar, List, FileText, Loader2 } from "lucide-react";
import { useGuideContent } from "@/content";
import type { Guide } from "@/content";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { getLocalizedValue } from "@/lib/localization";

import { useTranslation } from "@/shared/hooks/useTranslation";
import { useHashScrollOnLoad } from "@/shared/hooks/useHashScrollOnLoad";

// Lazy load PDFViewer
const PDFViewer = lazy(() => import("@/shared/components/blocks/PDFViewer"));

const PDFViewerFallback = () => (
  <div className="min-h-[600px] flex items-center justify-center bg-muted/30 rounded-lg">
    <Loader2 className="h-10 w-10 animate-spin text-primary" />
  </div>
);

/**
 * Check if a file path points to a PDF file
 */
const isPDFFile = (path: string | undefined): boolean => {
  if (!path) return false;
  return path.toLowerCase().endsWith(".pdf");
};

/**
 * Normalize file path for cross-platform compatibility
 */
const normalizePath = (path: string): string => {
  return path.replace(/\\/g, "/");
};

const GuideDetailPage = () => {
  const { unique_key } = useParams<{ unique_key: string }>();
  const { currentLanguage } = useLanguage();
  const { t } = useTranslation();

  const [activeSection, setActiveSection] = useState<string>("");
  const [pdfPageCount, setPdfPageCount] = useState<number>(0);

  const loaderData = useLoaderData() as {
    guide: Guide;
    guides: Guide[];
  };
  const { guide, guides } = loaderData;

  // Load guide markdown content
  const {
    rawContent,
    sections: markdownSections,
    isLoading: contentLoading,
  } = useGuideContent(guide?.content_ref);

  // Check if content is a PDF file
  const isPDF = useMemo(() => isPDFFile(guide?.content_ref), [guide?.content_ref]);
  const hasPdfAttachment = useMemo(() => !!guide?.pdf_attachment, [guide?.pdf_attachment]);

  // Resolve PDF path helper
  const resolvePdfPath = (path: string | undefined): string => {
    if (!path) return "";
    const normalized = normalizePath(path);
    const filename = normalized.split("/").pop() || normalized;
    if (filename.endsWith(".pdf")) {
      return `/guides/${filename}`;
    }
    return normalized;
  };

  const pdfPath = useMemo(
    () => (isPDF ? resolvePdfPath(guide?.content_ref) : ""),
    [isPDF, guide?.content_ref],
  );
  const attachmentPdfPath = useMemo(
    () => resolvePdfPath(guide?.pdf_attachment),
    [guide?.pdf_attachment],
  );

  useHashScrollOnLoad({
    enabled: !isPDF,
    ready: !contentLoading && !!rawContent,
  });

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
      setActiveSection(sectionId);
    }
  };

  if (!loaderData?.guide) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
          <ResponsiveContainer>
            <Breadcrumb
              items={[
                { label: t("nav.guides"), href: "/guides" },
                { label: t("guideDetail.notFound") },
              ]}
            />
            <div className="text-center py-16">
              <h1 className="text-2xl font-bold text-foreground mb-4">
                {t("guideDetail.notFound")}
              </h1>
              <Link to="/guides">
                <Button>{t("guideDetail.backToGuides")}</Button>
              </Link>
            </div>
          </ResponsiveContainer>
        </main>
      </div>
    );
  }

  const guideTitle = getLocalizedValue(guide.localizedTitle, currentLanguage);
  const guideSummary = getLocalizedValue(guide.localizedSummary, currentLanguage);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
        <ResponsiveContainer>
          <Breadcrumb
            items={[{ label: t("nav.guides"), href: "/guides" }, { label: guideTitle }]}
          />

          <article className="animate-fade-in">
            {/* Hero Banner */}
            <div className="relative aspect-21/9 rounded-xl sm:rounded-2xl overflow-hidden mb-6 sm:mb-8">
              <DatasetImage
                src={guide.image}
                alt={guideTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8">
                <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold text-white mb-2 sm:mb-4">
                  {guideTitle}
                </h1>
                <p className="text-sm sm:text-lg text-white/90 max-w-3xl line-clamp-2 sm:line-clamp-none">
                  {guideSummary}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
              <aside className="lg:col-span-1 order-2 lg:order-1">
                <div className="lg:sticky lg:top-24 space-y-6">
                  {!isPDF && markdownSections.length > 0 && (
                    <Card className="border-border/50 bg-card shadow-card">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <List className="h-5 w-5 text-primary" />
                          {t("guideDetail.tableOfContents")}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <nav className="space-y-1">
                          {markdownSections
                            .filter((section: any) => section.level <= 2)
                            .map((section: any, index: number) => {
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

                  {/* Guide Info */}
                  <Card className="border-border/50 bg-card shadow-card">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">{t("guideDetail.guideInfo")}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 pt-0">
                      <div className="flex items-center gap-3 text-sm">
                        <Clock className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground">{t("guideDetail.readTime")}</span>
                        <span className="font-medium">{guide.read_time}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <User className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground">{t("guideDetail.author")}</span>
                        <span className="font-medium">{guide.author}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Calendar className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground">{t("guideDetail.updated")}</span>
                        <span className="font-medium">{guide.updated_at}</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </aside>

              {/* Main Content */}
              <div className="lg:col-span-3 order-1 lg:order-2 space-y-6">
                <Card className="border-border/50 bg-card shadow-card pt-4">
                  <CardContent>
                    {!isPDF &&
                      (contentLoading ? (
                        <div className="text-center py-8">
                          <p className="text-muted-foreground">{t("guideDetail.loadingContent")}</p>
                        </div>
                      ) : rawContent ? (
                        <MarkdownRenderer content={rawContent} />
                      ) : null)}

                    {(isPDF || hasPdfAttachment) && (
                      <div
                        className={
                          !isPDF && hasPdfAttachment ? "mt-8 pt-8 border-t border-border/50" : ""
                        }
                      >
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                          <FileText className="h-4 w-4" />
                          <span>
                            {hasPdfAttachment && !isPDF ? "PDF Attachment" : "PDF Document"}
                          </span>
                        </div>
                        <Suspense fallback={<PDFViewerFallback />}>
                          <PDFViewer
                            filePath={isPDF ? pdfPath : attachmentPdfPath}
                            title={guideTitle}
                            className="min-h-[600px]"
                            onLoadSuccess={(pages) => setPdfPageCount(pages)}
                          />
                        </Suspense>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Additional standalone resources */}
                <Card className="border-border/50 bg-linear-to-br from-primary/5 to-accent/5 shadow-card">
                  <CardHeader>
                    <CardTitle>Try standalone features</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Link to="/quizzes">
                        <Button variant="outline" className="w-full justify-start">
                          Take Quizzes
                        </Button>
                      </Link>
                      <Link to="/trainings">
                        <Button variant="outline" className="w-full justify-start">
                          Browse Trainings
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Related Content */}
            <RelatedContent
              title={t("guideDetail.relatedGuides")}
              items={guides
                .filter((g) => g.id !== guide.id)
                .slice(0, 4)
                .map((g) => ({
                  id: g.id,
                  title: getLocalizedValue(g.localizedTitle, currentLanguage),
                  image: g.image,
                  href: `/guides/${g.unique_key}`,
                  description: getLocalizedValue(g.localizedSummary, currentLanguage),
                }))}
              viewAllHref="/guides"
              viewAllLabel={t("guideDetail.viewAllGuides")}
            />
          </article>
        </ResponsiveContainer>
      </main>
    </div>
  );
};

export default GuideDetailPage;
