/**
 * Content Management Schema Definitions (Standalone Version)
 */

import { LocalizedString } from "@/lib/localization";

export interface BaseContent {
  id: number;
  title: string;
  unique_key: string;
  summary: string;
  updated_at: string;
  author: string;
  status: "draft" | "published" | "archived";
  related_ids?: string[];
}

export interface Guide extends BaseContent {
  content_ref: string;
  read_time: string;
  image: string;
  pdf_attachment?: string;
  localizedTitle: LocalizedString;
  localizedSummary: LocalizedString;
  content: LocalizedString;
}

export type QuizDifficulty = "Easy" | "Medium" | "Hard";

export type QuizStatus = "draft" | "published" | "archived";

export interface Quiz {
  id: number;
  unique_key: string;
  name: LocalizedString;
  description: LocalizedString;
  image: string;
  difficulty: QuizDifficulty;
  time_limit: number;
  question_count: number;
  questions_ref: string;
  status: QuizStatus;
  updated_at: string;
  author: string;
}

export interface Training {
  id: number;
  unique_key: string;
  day: number;
  content_ref: string;
  image: string;
  related_guide_ids?: string[];
  related_quiz_ids?: string[];
  author: string;
  status: "draft" | "published" | "archived";
  localizedTitle: LocalizedString;
  localizedSummary: LocalizedString;
}

export const REQUIRED_FIELDS: Record<string, string[]> = {
  base: ["id", "unique_key", "updated_at", "author", "status"],
  guide: ["content_ref", "read_time", "image"],
  training: ["day", "content_ref", "image"],
  quiz: ["id", "unique_key", "difficulty", "questions_ref"],
};

export const VALID_STATUSES = ["draft", "published", "archived"] as const;
export const VALID_QUIZ_DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export const VALID_QUIZ_STATUSES = ["draft", "published", "archived"] as const;
