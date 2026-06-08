import { BookOpen, Target, HelpCircle, Users } from "lucide-react";
import type { SearchResult, SearchResults } from "@/lib/services";
import type { LanguageCode } from "@/lib/localization";
import { getLocalizedValue } from "@/lib/localization";

export const CONTENT_TYPE_CONFIG: Record<
  SearchResult["type"],
  { label: string; icon: typeof Users; color: string }
> = {
  guide: { label: "Guides", icon: BookOpen, color: "text-stm" },
  training: { label: "Trainings", icon: Target, color: "text-stm" },
  quiz: { label: "Quizzes", icon: HelpCircle, color: "text-tec" },
};

export const CONTENT_TYPE_ORDER: SearchResult["type"][] = ["guide", "training", "quiz"];

export function getResultsByType(
  results: SearchResults,
  type: SearchResult["type"],
): SearchResult[] {
  switch (type) {
    case "guide":
      return results.guides || [];
    case "training":
      return results.trainings || [];
    case "quiz":
      return results.quizzes || [];
    default:
      return [];
  }
}

export function getFlattenedResults(results: SearchResults): SearchResult[] {
  const flattened: SearchResult[] = [];

  for (const type of CONTENT_TYPE_ORDER) {
    const typeResults = getResultsByType(results, type);
    flattened.push(...typeResults);
  }

  return flattened;
}
