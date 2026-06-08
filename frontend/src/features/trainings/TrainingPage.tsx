import { Link } from "react-router-dom";
import { Header } from "@/shared/layouts";
import { Breadcrumb, ResponsiveContainer, DatasetImage } from "@/shared/components";
import { Card, CardContent, CardDescription, CardHeader } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { ChevronRight } from "lucide-react";
import { useTrainings } from "@/content/hooks";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { getLocalizedValue } from "@/lib/localization";
import { useTranslation } from "@/shared/hooks/useTranslation";

const TrainingPage = () => {
  const { currentLanguage } = useLanguage();
  const { t } = useTranslation();
  const { data: trainings = [] } = useTrainings();

  const publishedTrainings = trainings
    .filter((t) => t.status === "published")
    .sort((a, b) => a.day - b.day);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main id="main-content" className="pt-24 pb-8 sm:pt-28" tabIndex={-1}>
        <ResponsiveContainer>
          <Breadcrumb
            items={[{ label: t("nav.guides"), href: "/guides" }, { label: t("training.title") }]}
          />

          <div className="mb-6 sm:mb-8 animate-fade-in">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-2">
              {t("training.title")}
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground">{t("training.subtitle")}</p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {publishedTrainings.map((training) => (
              <Link key={training.id} to={`/trainings/${training.unique_key}`} className="block">
                <Card className="group cursor-pointer overflow-hidden border-border/50 bg-card shadow-card hover:shadow-hover transition-all duration-200 hover:-translate-y-0.5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-0 md:h-64">
                    <div className="relative h-48 md:h-64 overflow-hidden">
                      <DatasetImage
                        src={training.image}
                        alt={getLocalizedValue(training.localizedTitle, currentLanguage)}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute top-3 left-3">
                        <Badge className="bg-primary text-primary-foreground text-lg font-bold px-4 py-2">
                          {t("training.day", { day: training.day })}
                        </Badge>
                      </div>
                    </div>

                    <div className="md:col-span-2 p-6 flex flex-col">
                      <CardHeader className="p-0 mb-4 shrink-0">
                        <h3 className="text-2xl font-bold text-foreground mb-2 line-clamp-2">
                          {getLocalizedValue(training.localizedTitle, currentLanguage)}
                        </h3>
                        <CardDescription className="text-base line-clamp-3">
                          {getLocalizedValue(training.localizedSummary, currentLanguage)}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="p-0 grow flex flex-col justify-end">
                        <Button className="w-full md:w-auto group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                          {t("training.startDay", { day: training.day })}
                          <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                      </CardContent>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </ResponsiveContainer>
      </main>
    </div>
  );
};

export default TrainingPage;
