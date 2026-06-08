import type { Quiz, Question, QuizFilters } from "./quiz-types";
import type { LocalizedString } from "@/lib/localization";
import { contentLoader } from "@/content/loader";
import {
  parseQuestionMarkdown,
  getValidQuestions,
  type QuestionValidationError,
} from "@/content/utils/question-parser";
import { loadMarkdownContentAsync } from "@/content/utils/markdown-loader";

const quizzesByKey: Map<string, Quiz> = new Map();
let quizParserStrictMode = import.meta.env.VITE_QUIZ_PARSER_STRICT === "true";

export interface LoadQuestionsDiagnostics {
  questions: Question[];
  errors: QuestionValidationError[];
  strictMode: boolean;
  blockedByStrictMode: boolean;
}

export interface LoadQuestionsOptions {
  strict?: boolean;
}

export function setQuizParserStrictMode(strictMode: boolean): void {
  quizParserStrictMode = strictMode;
}

export function getQuizParserStrictMode(): boolean {
  return quizParserStrictMode;
}

function formatParserError(error: QuestionValidationError): string {
  return `Q${error.questionIndex} [${error.field}] ${error.message}`;
}

export async function loadQuizzes(): Promise<Quiz[]> {
  const quizzes = await contentLoader.loadQuizzes();

  quizzesByKey.clear();
  for (const quiz of quizzes) {
    quizzesByKey.set(quiz.unique_key, quiz);
  }

  return quizzes;
}

export function getQuizByKey(uniqueKey: string): Quiz | undefined {
  return quizzesByKey.get(uniqueKey) ?? contentLoader.getQuizByUniqueKey(uniqueKey);
}

export async function getQuizByKeyAsync(uniqueKey: string): Promise<Quiz | undefined> {
  await loadQuizzes();
  return quizzesByKey.get(uniqueKey);
}

export async function loadQuestions(questionsRef: string): Promise<Question[]> {
  const result = await loadQuestionsWithDiagnostics(questionsRef);
  return result.questions;
}

export async function loadQuestionsWithDiagnostics(
  questionsRef: string,
  options: LoadQuestionsOptions = {},
): Promise<LoadQuestionsDiagnostics> {
  const strictMode = options.strict ?? quizParserStrictMode;

  try {
    if (!questionsRef?.trim()) {
      return { questions: [], errors: [], strictMode, blockedByStrictMode: false };
    }

    const markdownContent = await loadMarkdownContentAsync(questionsRef.trim());
    if (!markdownContent) {
      console.warn(`Question file not found: ${questionsRef}`);
      return { questions: [], errors: [], strictMode, blockedByStrictMode: false };
    }

    const parseResult = parseQuestionMarkdown(markdownContent, { strict: strictMode });
    const errors = parseResult.errors;

    if (errors.length > 0) {
      const message = errors.slice(0, 5).map(formatParserError).join(" | ");
      const suffix = errors.length > 5 ? ` | +${errors.length - 5} more` : "";
      console.warn(
        `Question parse diagnostics for ${questionsRef} (strict=${strictMode}): ${message}${suffix}`,
      );
    }

    return {
      questions: getValidQuestions(parseResult),
      errors,
      strictMode,
      blockedByStrictMode: strictMode && errors.length > 0,
    };
  } catch (error) {
    console.error(`Failed to load questions from ${questionsRef}:`, error);
    return { questions: [], errors: [], strictMode, blockedByStrictMode: false };
  }
}

export function filterQuizzes(quizzes: Quiz[], filters: QuizFilters): Quiz[] {
  return quizzes.filter((quiz) => {
    if (filters.difficulty && quiz.difficulty !== filters.difficulty) {
      return false;
    }

    if (filters.status && quiz.status !== filters.status) {
      return false;
    }

    return true;
  });
}

function localizedStringContains(localizedString: LocalizedString, searchTerm: string): boolean {
  const lowerSearchTerm = searchTerm.toLowerCase();

  if (localizedString.en?.toLowerCase().includes(lowerSearchTerm)) return true;
  if (localizedString.jp?.toLowerCase().includes(lowerSearchTerm)) return true;
  if (localizedString.cn?.toLowerCase().includes(lowerSearchTerm)) return true;
  if (localizedString.tw?.toLowerCase().includes(lowerSearchTerm)) return true;
  if (localizedString.kr?.toLowerCase().includes(lowerSearchTerm)) return true;

  return false;
}

export function searchQuizzes(quizzes: Quiz[], searchTerm: string): Quiz[] {
  if (!searchTerm || searchTerm.trim() === "") {
    return quizzes;
  }

  const trimmedTerm = searchTerm.trim();

  return quizzes.filter((quiz) => localizedStringContains(quiz.name, trimmedTerm));
}

export function clearQuizCache(): void {
  quizzesByKey.clear();
}

export function getPublishedQuizzes(quizzes: Quiz[]): Quiz[] {
  return quizzes.filter((quiz) => quiz.status === "published");
}
