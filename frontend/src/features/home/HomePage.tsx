import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header, Footer } from "@/shared/layouts";
import { ResponsiveContainer, DatasetImage } from "@/shared/components";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Progress } from "@/shared/components/ui/progress";
import {
  BookOpen,
  GraduationCap,
  HelpCircle,
  ChevronRight,
  Trophy,
  Target,
  Star,
  Flame,
  Clock,
  BookMarked,
  Play,
  CheckCircle2,
  Award,
  Sparkle,
} from "lucide-react";
import { useGuides, useTrainings } from "@/content/hooks";
import { useQuizzes } from "@/features/quizzes/useQuizzes";
import { useQuizResults } from "@/features/quizzes/useQuizResults";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { getLocalizedValue } from "@/lib/localization";
import { useTranslation } from "@/shared/hooks/useTranslation";
import { PrismCapsuleSearch } from "@/features/search/PrismCapsuleSearch";
import type { LanguageCode } from "@/lib/localization";
import type { QuizDifficulty } from "@/features/quizzes/quiz-types";

// Localized greetings and static texts
const greetings = {
  en: "Welcome to the Academy, Challenger!",
  jp: "戦術アカデミーへようこそ、チャレンジャー！",
  vi: "Chào mừng đến với Học viện Chiến thuật, Challenger!",
};

const statsHeaderTitle = {
  en: "Academy Performance",
  jp: "アカデミー成績一覧",
  vi: "Thành tích Học tập",
};

const statsHeaderDesc = {
  en: "Real-time metrics of your active training and quiz records.",
  jp: "トレーニングとクイズの挑戦状況をリアルタイムで追跡します。",
  vi: "Chỉ số thực tế về tiến trình đào tạo và kết quả trắc nghiệm của bạn.",
};

const statsLabels = {
  journey: {
    en: "Training Roadmap Progress",
    jp: "トレーニング進捗",
    vi: "Tiến độ lộ trình học tập",
  },
  avgScore: {
    en: "Average Quiz Score",
    jp: "クイズ平均スコア",
    vi: "Điểm trắc nghiệm trung bình",
  },
  perfect: {
    en: "Perfect Masteries",
    jp: "満点合格のクイズ",
    vi: "Bài thi đạt điểm tuyệt đối",
  },
  guides: {
    en: "Knowledge Guides Read",
    jp: "利用可能なガイド",
    vi: "Tài liệu hướng dẫn sẵn có",
  },
};

const sectionsTitle = {
  journey: {
    en: "Academy Training Roadmap",
    jp: "アカデミー・トレーニング・ロードマップ",
    vi: "Lộ trình Đào tạo Học viện",
  },
  journeyDesc: {
    en: "Follow this day-by-day chronological training program designed to optimize your lineup step-by-step.",
    jp: "チーム編成を段階的に最適化するために設計された、日ごとのトレーニングプログラムに従ってください。",
    vi: "Tham gia chương trình học tập bài bản theo từng ngày giúp tối ưu hóa đội hình thi đấu của bạn.",
  },
  quizWidgetTitle: {
    en: "Academy Challenge Center",
    jp: "アカデミー・チャレンジ・センター",
    vi: "Trung tâm Thử thách Trắc nghiệm",
  },
  quizWidgetDesc: {
    en: "Test your theoretical understanding. Perfect scores earn the prestigious Strategy Master badge!",
    jp: "理論的な理解度をテストしましょう。満点を獲得して名誉あるタクティカルマスターのバッジを手に入れましょう！",
    vi: "Thử thách vốn lý thuyết của bạn. Đạt điểm tuyệt đối để nhận huy hiệu Chiến thuật gia Master danh giá!",
  },
  guidesTitle: {
    en: "Academy Knowledge Hub",
    jp: "アカデミーナレッジハブ",
    vi: "Thư viện Kiến thức Học viện",
  },
  guidesDesc: {
    en: "Deep dive into special articles, detailed character builds, and event schedules.",
    jp: "特別コラム、詳細なキャラクタービルド、イベントスケジュールなどを深く学びましょう。",
    vi: "Đọc thêm các bài viết chuyên sâu, hướng dẫn xây dựng nhân vật và lịch trình sự kiện chi kiện.",
  },
  dayStatusPerfect: {
    en: "Mastered",
    jp: "マスター済",
    vi: "Hoàn hảo",
  },
  dayStatusCompleted: {
    en: "Completed",
    jp: "完了",
    vi: "Đã hoàn thành",
  },
  dayStatusInProgress: {
    en: "In Progress",
    jp: "進行中",
    vi: "Đang làm",
  },
  dayStatusNotStarted: {
    en: "Not Started",
    jp: "未着手",
    vi: "Chưa bắt đầu",
  },
  associatedGuides: {
    en: "Read Guide",
    jp: "ガイドを読む",
    vi: "Đọc hướng dẫn",
  },
  associatedQuizzes: {
    en: "Take Quiz",
    jp: "クイズに挑戦",
    vi: "Làm trắc nghiệm",
  },
};

const HomePage = () => {
  const { currentLanguage } = useLanguage();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleCardClick = (e: React.MouseEvent<HTMLDivElement>, key: string) => {
    const target = e.target as HTMLElement;
    if (target.closest("a") || target.closest("button")) {
      return;
    }
    navigate(`/trainings/${key}`);
  };

  // Load active data
  const { data: guides = [] } = useGuides();
  const { data: trainings = [] } = useTrainings();
  const { data: quizzes = [] } = useQuizzes();
  const { results = [] } = useQuizResults();

  // Filter training program
  const sortedTrainings = useMemo(() => {
    return [...trainings].filter((t) => t.status === "published").sort((a, b) => a.day - b.day);
  }, [trainings]);

  // Calculations for dynamic stats
  const totalTrainingsCount = sortedTrainings.length;

  const completedDaysCount = useMemo(() => {
    if (totalTrainingsCount === 0 || results.length === 0) return 0;
    return sortedTrainings.filter((training) => {
      const quizIds = training.related_quiz_ids || [];
      if (quizIds.length === 0) return false;
      return quizIds.some((qId) => results.some((r) => r.quizId === qId));
    }).length;
  }, [sortedTrainings, results, totalTrainingsCount]);

  const trainingCompletionRate = useMemo(() => {
    return totalTrainingsCount > 0 ? (completedDaysCount / totalTrainingsCount) * 100 : 0;
  }, [completedDaysCount, totalTrainingsCount]);

  const avgQuizScore = useMemo(() => {
    if (results.length === 0) return 0;
    return Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length);
  }, [results]);

  const perfectQuizzesCount = useMemo(() => {
    if (results.length === 0) return 0;
    const uniquePerfectQuizIds = new Set(
      results.filter((r) => r.percentage === 100).map((r) => r.quizId),
    );
    return uniquePerfectQuizIds.size;
  }, [results]);

  const totalGuidesCount = useMemo(() => {
    return guides.filter((g) => g.status === "published").length;
  }, [guides]);

  // Determine chronological training program status
  const getTrainingDayStatus = (quizIds: string[] = []) => {
    if (quizIds.length === 0) return "not-started";

    const dayAttempts = results.filter((r) => quizIds.includes(r.quizId));
    if (dayAttempts.length === 0) return "not-started";

    const completedQuizIds = new Set(dayAttempts.map((r) => r.quizId));
    const allAttempted = quizIds.every((qId) => completedQuizIds.has(qId));

    if (!allAttempted) return "in-progress";

    const allPerfect = quizIds.every((qId) => {
      const quizResults = dayAttempts.filter((r) => r.quizId === qId);
      return Math.max(...quizResults.map((r) => r.percentage)) === 100;
    });

    return allPerfect ? "perfect" : "completed";
  };

  // Get guide names fortimeline mapping
  const getGuideName = (guideKey: string) => {
    const guideItem = guides.find((g) => g.unique_key === guideKey);
    return guideItem ? getLocalizedValue(guideItem.localizedTitle, currentLanguage) : guideKey;
  };

  // Get quiz names for timeline mapping
  const getQuizName = (quizKey: string) => {
    const quizItem = quizzes.find((q) => q.unique_key === quizKey);
    return quizItem ? getLocalizedValue(quizItem.name, currentLanguage) : quizKey;
  };

  // Helper for quiz difficulty badge colors
  const getDifficultyBadgeColor = (difficulty: QuizDifficulty): string => {
    switch (difficulty) {
      case "Easy":
        return "bg-accent/20 hover:bg-accent/30 text-accent border-accent/30";
      case "Medium":
        return "bg-primary/20 hover:bg-primary/30 text-primary border-primary/30";
      case "Hard":
        return "bg-destructive/20 hover:bg-destructive/30 text-destructive border-destructive/30";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  // Calculate Featured Challenge of the Day
  const featuredQuiz = useMemo(() => {
    const publishedQuizzes = quizzes.filter((q) => q.status === "published");
    if (publishedQuizzes.length === 0) return null;

    // 1. Prioritize a quiz that has never been attempted
    const notAttempted = publishedQuizzes.filter(
      (quiz) => !results.some((r) => r.quizId === quiz.unique_key),
    );
    if (notAttempted.length > 0) {
      const dayIndex = new Date().getDate() % notAttempted.length;
      return { quiz: notAttempted[dayIndex], reason: "new" as const };
    }

    // 2. Prioritize a quiz with lowest best score (room for improvement)
    const quizBestScores = publishedQuizzes.map((quiz) => {
      const quizResults = results.filter((r) => r.quizId === quiz.unique_key);
      const bestScore =
        quizResults.length > 0 ? Math.max(...quizResults.map((r) => r.percentage)) : 0;
      return { quiz, bestScore };
    });

    const lowest = quizBestScores.reduce(
      (min, curr) => (curr.bestScore < min.bestScore ? curr : min),
      quizBestScores[0],
    );

    if (lowest && lowest.bestScore < 100) {
      return { quiz: lowest.quiz, reason: "improve" as const };
    }

    // 3. Fallback: all quizzes are perfect, suggest a random one for revision
    const dayIndex = new Date().getDate() % publishedQuizzes.length;
    return { quiz: publishedQuizzes[dayIndex], reason: "practice" as const };
  }, [quizzes, results]);

  // Featured popular guides
  const featuredGuides = useMemo(() => {
    return guides.filter((g) => g.status === "published").slice(0, 3);
  }, [guides]);

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary selection:text-primary-foreground">
      <Header />

      <main className="grow">
        {/* Vibrant Dynamic Hero Banner */}
        <section className="relative w-full min-h-[500px] border-b border-border/30 py-50 lg:py-60 flex items-center overflow-hidden bg-background">
          {/* Animated Gradient Background */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[60%] rounded-full bg-primary/20 blur-[120px] mix-blend-screen animate-pulse duration-10000" />
            <div className="absolute top-[20%] right-[-10%] w-[40%] h-[50%] rounded-full bg-secondary/20 blur-[100px] mix-blend-screen animate-pulse duration-7000 delay-1000" />
            <div className="absolute bottom-[-20%] left-[20%] w-[60%] h-[60%] rounded-full bg-blue-500/10 blur-[150px] mix-blend-screen animate-pulse duration-8000 delay-2000" />

            {/* Subtle grid pattern overlay */}
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+CjxyZWN0IHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDUpIiBzdHJva2Utd2lkdGg9IjEiLz4KPC9zdmc+')] opacity-20 dark:opacity-10 mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]" />
          </div>

          <div className="absolute inset-0 z-0 bg-linear-to-b from-background/40 via-background/60 to-background" />

          <ResponsiveContainer className="relative z-10 flex flex-col items-center justify-center gap-20 text-center">
            {/* Top: Academy Welcome & Search */}
            <div className="w-full max-w-4xl space-y-18 animate-fade-in-up flex flex-col items-center relative">
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-transparent bg-clip-text bg-linear-to-r from-foreground via-foreground/90 to-muted-foreground leading-tight tracking-tighter drop-shadow-sm px-4">
                {greetings[currentLanguage as LanguageCode] || greetings.en}
              </h1>

              {/* Dynamic Search Box with glow effect */}
              <div className="relative w-full max-w-4xl px-6 group">
                <div className="relative">
                  <PrismCapsuleSearch placeholder={t("hero.searchPlaceholder")} />
                </div>
              </div>
            </div>

            {/* Bottom: Solid Performance Overview & Visual Banner */}
            <div
              className="w-full max-w-3xl space-y-6 animate-fade-in-up mx-auto relative z-10"
              style={{ animationDelay: "150ms" }}
            >
              {/* Premium Solid Stats Card */}
              <Card className="border-border bg-card text-card-foreground shadow-2xl rounded-4xl overflow-hidden relative group">
                <div className="absolute inset-0 bg-linear-to-br from-primary/10 via-transparent to-secondary/10 opacity-50 group-hover:opacity-100 transition-opacity duration-700" />

                <CardHeader className="pb-5 border-b border-border/20 relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-primary/20 text-primary shadow-inner">
                      <Award className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold text-foreground tracking-tight">
                        {statsHeaderTitle[currentLanguage as LanguageCode] || statsHeaderTitle.en}
                      </CardTitle>
                      <CardDescription className="text-muted-foreground font-medium text-sm mt-0.5">
                        {statsHeaderDesc[currentLanguage as LanguageCode] || statsHeaderDesc.en}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-6 space-y-7 relative z-10 p-6 md:p-8">
                  {/* Progress bar */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm font-bold text-foreground">
                      <span className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-primary" />
                        {statsLabels.journey[currentLanguage as LanguageCode] ||
                          statsLabels.journey.en}
                      </span>
                      <span className="bg-background/50 px-3 py-1 rounded-full text-xs border border-border/30 shadow-xs">
                        {completedDaysCount}/{totalTrainingsCount} Days (
                        {trainingCompletionRate.toFixed(0)}%)
                      </span>
                    </div>
                    <Progress
                      value={trainingCompletionRate}
                      className="h-3 bg-black/5 dark:bg-white/5 shadow-inner"
                      indicatorClassName="bg-linear-to-r from-primary to-secondary"
                    />
                  </div>

                  {/* Grid metrics */}
                  <div className="grid grid-cols-2 gap-5">
                    {/* Avg Score */}
                    <div className="p-5 rounded-2xl bg-muted/40 border border-border/50 flex flex-col justify-between hover:bg-muted/70 transition-all duration-300 shadow-xs group/stat cursor-default">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3 font-semibold">
                        <Trophy className="h-4 w-4 text-yellow-500 group-hover/stat:scale-110 transition-transform" />
                        <span>
                          {statsLabels.avgScore[currentLanguage as LanguageCode] ||
                            statsLabels.avgScore.en}
                        </span>
                      </div>
                      <div className="text-4xl font-black text-foreground tracking-tighter">
                        {results.length > 0 ? `${avgQuizScore}%` : "—"}
                      </div>
                    </div>

                    {/* Perfect score count */}
                    <div className="p-5 rounded-2xl bg-muted/40 border border-border/50 flex flex-col justify-between hover:bg-muted/70 transition-all duration-300 shadow-xs group/stat cursor-default">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3 font-semibold">
                        <Star className="h-4 w-4 text-amber-500 fill-amber-500 group-hover/stat:rotate-12 transition-transform" />
                        <span>
                          {statsLabels.perfect[currentLanguage as LanguageCode] ||
                            statsLabels.perfect.en}
                        </span>
                      </div>
                      <div className="text-4xl font-black text-foreground tracking-tighter">
                        {perfectQuizzesCount}
                      </div>
                    </div>

                    {/* Total guides */}
                    <div className="p-5 rounded-2xl bg-muted/40 border border-border/50 col-span-2 flex items-center justify-between hover:bg-muted/70 transition-all duration-300 shadow-xs group/stat cursor-default">
                      <div className="flex items-center gap-3 text-sm text-foreground">
                        <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shadow-inner group-hover/stat:scale-110 transition-transform">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <span className="font-bold text-base">
                          {statsLabels.guides[currentLanguage as LanguageCode] ||
                            statsLabels.guides.en}
                        </span>
                      </div>
                      <div className="text-3xl font-black text-foreground pr-2 tracking-tighter">
                        {totalGuidesCount}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ResponsiveContainer>
        </section>

        {/* Training journey program timeline */}
        <section className="py-20 bg-background overflow-hidden border-b border-border/20">
          <ResponsiveContainer>
            <div className="max-w-3xl mx-auto text-center mb-16 space-y-3">
              <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight flex items-center justify-center gap-3">
                <GraduationCap className="h-8 w-8 text-primary" />
                {sectionsTitle.journey[currentLanguage as LanguageCode] || sectionsTitle.journey.en}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto font-medium">
                {sectionsTitle.journeyDesc[currentLanguage as LanguageCode] ||
                  sectionsTitle.journeyDesc.en}
              </p>
            </div>

            {/* Vertical timeline program */}
            <div className="relative max-w-4xl mx-auto pl-4 sm:pl-0">
              {/* Solid vertical line */}
              <div className="absolute left-8 sm:left-1/2 top-4 bottom-4 w-0.5 bg-border/60 transform -translate-x-1/2" />

              {sortedTrainings.map((training, index) => {
                const status = getTrainingDayStatus(training.related_quiz_ids);
                const isEven = index % 2 === 0;

                // Color configuration based on completion state
                let statusBadgeColor = "bg-muted text-muted-foreground border-border/50";
                let statusBadgeText =
                  sectionsTitle.dayStatusNotStarted[currentLanguage as LanguageCode] ||
                  sectionsTitle.dayStatusNotStarted.en;
                let statusNodeStyle = "border-border bg-card text-muted-foreground";
                let statusNodeIcon = <span className="text-xs">{training.day}</span>;

                if (status === "perfect") {
                  statusBadgeColor =
                    "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/20";
                  statusBadgeText =
                    sectionsTitle.dayStatusPerfect[currentLanguage as LanguageCode] ||
                    sectionsTitle.dayStatusPerfect.en;
                  statusNodeStyle =
                    "border-yellow-500 bg-yellow-500/5 dark:bg-yellow-500/10 text-yellow-500";
                  statusNodeIcon = <Sparkle className="h-4 w-4 fill-current text-yellow-500" />;
                } else if (status === "completed") {
                  statusBadgeColor =
                    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
                  statusBadgeText =
                    sectionsTitle.dayStatusCompleted[currentLanguage as LanguageCode] ||
                    sectionsTitle.dayStatusCompleted.en;
                  statusNodeStyle =
                    "border-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/10 text-emerald-500";
                  statusNodeIcon = <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
                } else if (status === "in-progress") {
                  statusBadgeColor =
                    "bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20";
                  statusBadgeText =
                    sectionsTitle.dayStatusInProgress[currentLanguage as LanguageCode] ||
                    sectionsTitle.dayStatusInProgress.en;
                  statusNodeStyle =
                    "border-orange-500 bg-orange-500/5 dark:bg-orange-500/10 text-orange-500";
                  statusNodeIcon = <Flame className="h-4 w-4 text-orange-500" />;
                }

                return (
                  <div
                    key={training.id}
                    className={`relative grid grid-cols-1 sm:grid-cols-12 gap-8 mb-12 sm:mb-16 last:mb-0`}
                  >
                    {/* Node Dot in Center */}
                    <div className="absolute left-8 sm:left-1/2 transform -translate-x-1/2 top-2 z-10">
                      <div
                        className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-sm shadow-xs transition-all duration-300 ${statusNodeStyle}`}
                      >
                        {statusNodeIcon}
                      </div>
                    </div>

                    {/* Timeline card container */}
                    <div
                      className={`col-span-1 sm:col-span-5 pl-14 sm:pl-0 ${
                        isEven ? "sm:text-right sm:col-start-1" : "sm:col-start-7 sm:order-last"
                      }`}
                    >
                      <div
                        onClick={(e) => handleCardClick(e, training.unique_key)}
                        className="block group cursor-pointer relative"
                      >
                        {/* Glow effect on hover */}
                        <div className="absolute -inset-0.5 bg-linear-to-r from-primary to-secondary rounded-2xl blur opacity-0 group-hover:opacity-30 transition duration-500" />
                        <Card className="relative border-border/50 bg-card hover:bg-card/90 transition-all duration-300 shadow-xs hover:shadow-xl hover:-translate-y-1 rounded-2xl overflow-hidden h-full flex flex-col">
                          {/* Top image */}
                          <Link
                            to={`/trainings/${training.unique_key}`}
                            className="block relative h-36 w-full overflow-hidden"
                          >
                            <DatasetImage
                              src={training.image}
                              alt={getLocalizedValue(training.localizedTitle, currentLanguage)}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0" />
                            <div className="absolute top-3 right-3">
                              <Badge
                                className={`${statusBadgeColor} font-bold text-xs uppercase tracking-wider`}
                              >
                                {statusBadgeText}
                              </Badge>
                            </div>
                            <div
                              className={`absolute bottom-2 ${isEven ? "sm:right-4 left-4 sm:left-auto" : "left-4"} text-xs font-black uppercase text-primary tracking-widest bg-background/90 dark:bg-card/90 px-2 py-0.5 rounded border border-border/30`}
                            >
                              {t("training.day", { day: training.day })}
                            </div>
                          </Link>

                          <CardHeader className="p-4 sm:p-5 pb-2">
                            <h3 className="text-lg sm:text-xl font-bold group-hover:text-primary transition-colors line-clamp-1">
                              <Link
                                to={`/trainings/${training.unique_key}`}
                                className="hover:underline"
                              >
                                {getLocalizedValue(training.localizedTitle, currentLanguage)}
                              </Link>
                            </h3>
                            <CardDescription className="text-xs sm:text-sm line-clamp-2 mt-1 font-medium">
                              {getLocalizedValue(training.localizedSummary, currentLanguage)}
                            </CardDescription>
                          </CardHeader>

                          <CardContent className="p-4 sm:p-5 pt-0 space-y-4">
                            {/* Roadmap step child details */}
                            {(training.related_guide_ids?.length || 0) +
                              (training.related_quiz_ids?.length || 0) >
                              0 && (
                              <div
                                className={`flex flex-wrap gap-2 pt-2 border-t border-border/40 ${isEven ? "sm:justify-end" : "justify-start"}`}
                              >
                                {/* Child Guides */}
                                {training.related_guide_ids?.map((guideKey) => (
                                  <Link
                                    key={guideKey}
                                    to={`/guides/${guideKey}`}
                                    className="inline-flex items-center gap-1 text-xs text-primary font-semibold bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-md transition-colors animate-none"
                                  >
                                    <BookMarked className="h-3 w-3" />
                                    <span>{getGuideName(guideKey)}</span>
                                  </Link>
                                ))}

                                {/* Child Quizzes */}
                                {training.related_quiz_ids?.map((quizKey) => (
                                  <Link
                                    key={quizKey}
                                    to={`/quizzes/${quizKey}`}
                                    className="inline-flex items-center gap-1 text-xs text-secondary font-semibold bg-secondary/10 hover:bg-secondary/20 px-2 py-1 rounded-md transition-colors animate-none"
                                  >
                                    <Trophy className="h-3 w-3" />
                                    <span>{getQuizName(quizKey)}</span>
                                  </Link>
                                ))}
                              </div>
                            )}

                            {/* CTA button */}
                            <div className={`flex ${isEven ? "sm:justify-end" : "justify-start"}`}>
                              <Link to={`/trainings/${training.unique_key}`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all duration-200 pointer-events-none"
                                >
                                  <span>{t("training.startDay", { day: training.day })}</span>
                                  <ChevronRight className="ml-1 h-4 w-4" />
                                </Button>
                              </Link>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ResponsiveContainer>
        </section>

        {/* Dynamic quiz challenge & motivating character quotes */}
        <section className="py-20 bg-muted/30 border-b border-border/20">
          <ResponsiveContainer className="grid grid-cols-1 gap-8 items-stretch">
            {/* Left: Challenge widget center */}
            <div className="flex flex-col justify-between">
              <div className="space-y-3 mb-6">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-secondary uppercase tracking-widest">
                  <Flame className="h-4 w-4 text-orange-500" />
                  <span>
                    {sectionsTitle.quizWidgetTitle[currentLanguage as LanguageCode] ||
                      sectionsTitle.quizWidgetTitle.en}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                  {t("quiz.title")}
                </h2>
                <p className="text-muted-foreground text-sm font-medium">
                  {sectionsTitle.quizWidgetDesc[currentLanguage as LanguageCode] ||
                    sectionsTitle.quizWidgetDesc.en}
                </p>
              </div>

              {/* Recommended Quiz Card */}
              {featuredQuiz?.quiz ? (
                <Link
                  to={`/quizzes/${featuredQuiz.quiz.unique_key}`}
                  className="block group grow relative"
                >
                  <div className="absolute -inset-0.5 bg-linear-to-br from-orange-500/50 via-primary/50 to-secondary/50 rounded-3xl blur opacity-0 group-hover:opacity-40 transition duration-500" />
                  <Card className="relative h-full border-border/50 bg-card shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 rounded-3xl overflow-hidden flex flex-col justify-between">
                    <div className="flex flex-col sm:flex-row h-full">
                      {/* Image header */}
                      <div className="relative w-full sm:w-56 h-36 sm:h-auto overflow-hidden shrink-0">
                        <DatasetImage
                          src={featuredQuiz.quiz.image}
                          alt={getLocalizedValue(featuredQuiz.quiz.name, currentLanguage)}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0" />
                        <div className="absolute top-3 left-3">
                          <Badge
                            className={`${getDifficultyBadgeColor(featuredQuiz.quiz.difficulty)} font-bold text-xs uppercase tracking-wider`}
                          >
                            {t(`difficulty.${featuredQuiz.quiz.difficulty.toLowerCase()}`) ||
                              featuredQuiz.quiz.difficulty}
                          </Badge>
                        </div>
                      </div>

                      {/* Content panel */}
                      <div className="p-5 flex-1 flex flex-col justify-center">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          {featuredQuiz.reason === "new" ? (
                            <Badge className="bg-yellow-500 hover:bg-yellow-600 text-yellow-950 font-bold uppercase tracking-wider text-[10px]">
                              {t("quiz.new")}
                            </Badge>
                          ) : featuredQuiz.reason === "improve" ? (
                            <Badge className="bg-orange-500 hover:bg-orange-600 text-white font-bold uppercase tracking-wider text-[10px]">
                              {t("quiz.improve")}
                            </Badge>
                          ) : (
                            <Badge className="bg-blue-500 hover:bg-blue-600 text-white font-bold uppercase tracking-wider text-[10px]">
                              {t("quiz.practiceMore")}
                            </Badge>
                          )}
                          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            {featuredQuiz.reason === "new"
                              ? t("quiz.tryThisQuiz")
                              : featuredQuiz.reason === "improve"
                                ? t("quiz.roomToImprove")
                                : t("quiz.practiceMore")}
                          </span>
                        </div>

                        <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {getLocalizedValue(featuredQuiz.quiz.name, currentLanguage)}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1 mb-4 font-medium">
                          {getLocalizedValue(featuredQuiz.quiz.description, currentLanguage)}
                        </p>

                        <div className="flex items-center justify-between border-t border-border/40 pt-3 mt-auto">
                          <div className="flex items-center gap-4 text-xs font-semibold text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <HelpCircle className="h-3.5 w-3.5" />
                              {featuredQuiz.quiz.question_count} {t("quiz.questions")}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {featuredQuiz.quiz.time_limit === 0
                                ? t("quiz.noLimit")
                                : `${Math.round(featuredQuiz.quiz.time_limit / 60)}m`}
                            </span>
                          </div>

                          <Button size="sm" className="shrink-0">
                            <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
                            {t("quiz.start")}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              ) : (
                <Card className="border-border/50 bg-card p-8 text-center rounded-3xl flex flex-col justify-center items-center grow">
                  <HelpCircle className="h-10 w-10 text-muted mb-3" />
                  <p className="text-muted-foreground text-sm font-medium">{t("quiz.noResults")}</p>
                </Card>
              )}
            </div>
          </ResponsiveContainer>
        </section>

        {/* Knowledge Guides grid hub */}
        <section className="py-20 border-b border-border/20">
          <ResponsiveContainer>
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between mb-12 gap-4">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-primary uppercase tracking-widest">
                  <BookOpen className="h-4 w-4" />
                  <span>
                    {sectionsTitle.guidesTitle[currentLanguage as LanguageCode] ||
                      sectionsTitle.guidesTitle.en}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                  {t("guides.title")}
                </h2>
                <p className="text-muted-foreground text-sm font-medium max-w-xl">
                  {sectionsTitle.guidesDesc[currentLanguage as LanguageCode] ||
                    sectionsTitle.guidesDesc.en}
                </p>
              </div>
              <Link to="/guides" className="shrink-0 group">
                <Button variant="outline" className="font-bold rounded-xl gap-1">
                  <span>{t("home.browseGuides")}</span>
                  <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>

            {/* Popular Guides Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredGuides.map((guide) => {
                const title = getLocalizedValue(guide.localizedTitle, currentLanguage);
                const summary = getLocalizedValue(guide.localizedSummary, currentLanguage);

                return (
                  <Link
                    key={guide.id}
                    to={`/guides/${guide.unique_key}`}
                    className="block group relative"
                  >
                    <div className="absolute -inset-0.5 bg-linear-to-r from-emerald-500/50 to-primary/50 rounded-2xl blur opacity-0 group-hover:opacity-30 transition duration-500" />
                    <Card className="relative h-full border-border/50 bg-card shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 rounded-2xl overflow-hidden flex flex-col justify-between">
                      <div>
                        {/* Image banner */}
                        <div className="relative h-44 overflow-hidden">
                          <DatasetImage
                            src={guide.image}
                            alt={title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0" />
                        </div>

                        {/* Title descriptions */}
                        <CardHeader className="p-5 pb-2">
                          <h3 className="text-base sm:text-lg font-bold group-hover:text-primary transition-colors line-clamp-1">
                            {title}
                          </h3>
                          <CardDescription className="text-xs sm:text-sm mt-1 line-clamp-2 font-medium">
                            {summary}
                          </CardDescription>
                        </CardHeader>
                      </div>

                      {/* Card meta tags */}
                      <CardContent className="p-5 pt-0 space-y-4">
                        <div className="flex items-center justify-between border-t border-border/30 pt-4 text-xs font-bold text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {guide.read_time}
                          </span>
                          <span className="text-primary group-hover:translate-x-1 transition-transform flex items-center gap-0.5">
                            <span>{t("guides.read")}</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}

              {featuredGuides.length === 0 && (
                <div className="col-span-3 text-center py-12">
                  <p className="text-muted-foreground text-sm font-medium">
                    {t("guides.noResults")}
                  </p>
                </div>
              )}
            </div>
          </ResponsiveContainer>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default HomePage;
