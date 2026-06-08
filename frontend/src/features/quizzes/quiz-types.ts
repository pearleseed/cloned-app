import type { LocalizedString } from "@/lib/localization";

export type QuestionType = "single_choice" | "multiple_choice" | "text_input";

export type QuizDifficulty = "Easy" | "Medium" | "Hard";

export type QuizStatus = "draft" | "published" | "archived";

export interface Quiz {
  id: number;
  unique_key: string;
  name: LocalizedString;
  description: LocalizedString;
  image: string;

  difficulty: QuizDifficulty;
  time_limit: number; // seconds, 0 for no limit
  question_count: number;
  questions_ref: string;
  status: QuizStatus;
  updated_at: string;
  author: string;
}

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  type: QuestionType;
  content: string;
  options: QuestionOption[];
  correctAnswer?: string;
  explanation?: string;
  timeLimit?: number; // per-question, seconds
  points: number;
}

export interface UserAnswer {
  questionId: string;
  selectedOptions: string[];
  textAnswer?: string;
  isCorrect: boolean;
  answeredAt: Date;
  timeTaken: number; // seconds
}

export interface QuizSession {
  id: string;
  quizId: string;
  startedAt: Date;
  currentQuestionIndex: number;
  answers: UserAnswer[];
  timeRemaining: number;
  status: "in_progress" | "completed" | "timed_out";
}

export interface QuizResult {
  id: string;
  quizId: string;
  quizName: string;
  userId: string;
  username: string;
  score: number;
  maxScore: number;
  percentage: number;
  correctCount: number;
  totalQuestions: number;
  timeTaken: number; // seconds
  completedAt: Date;
  answers: UserAnswer[];
}

export interface QuizFilters {
  difficulty?: QuizDifficulty;
  status?: QuizStatus;
}
