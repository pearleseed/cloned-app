import type { Question, QuizSession, UserAnswer, QuizResult } from "./quiz-types";

function generateSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function generateResultId(): string {
  return `result-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function createSession(
  quizId: string,
  _questions: Question[],
  timeLimit: number = 0,
): QuizSession {
  return {
    id: generateSessionId(),
    quizId,
    startedAt: new Date(),
    currentQuestionIndex: 0,
    answers: [],
    timeRemaining: timeLimit,
    status: "in_progress",
  };
}

export function validateSingleChoice(question: Question, selectedOptions: string[]): boolean {
  if (selectedOptions.length !== 1) {
    return false;
  }

  const selectedId = selectedOptions[0];
  const selectedOption = question.options.find((opt) => opt.id === selectedId);

  return selectedOption?.isCorrect === true;
}

export function validateMultipleChoice(question: Question, selectedOptions: string[]): boolean {
  const correctOptionIds = question.options.filter((opt) => opt.isCorrect).map((opt) => opt.id);

  if (selectedOptions.length !== correctOptionIds.length) {
    return false;
  }

  const allSelectedAreCorrect = selectedOptions.every((id) => correctOptionIds.includes(id));
  const allCorrectAreSelected = correctOptionIds.every((id) => selectedOptions.includes(id));

  return allSelectedAreCorrect && allCorrectAreSelected;
}

export function validateTextInput(question: Question, textAnswer: string | undefined): boolean {
  if (!textAnswer || !question.correctAnswer) {
    return false;
  }

  return textAnswer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase();
}

export function validateAnswer(
  question: Question,
  selectedOptions: string[],
  textAnswer?: string,
): boolean {
  switch (question.type) {
    case "single_choice":
      return validateSingleChoice(question, selectedOptions);
    case "multiple_choice":
      return validateMultipleChoice(question, selectedOptions);
    case "text_input":
      return validateTextInput(question, textAnswer);
    default:
      return false;
  }
}

export function submitAnswer(
  session: QuizSession,
  question: Question,
  selectedOptions: string[],
  textAnswer: string | undefined,
  timeTaken: number,
): QuizSession {
  const isCorrect = validateAnswer(question, selectedOptions, textAnswer);

  const userAnswer: UserAnswer = {
    questionId: question.id,
    selectedOptions,
    textAnswer,
    isCorrect,
    answeredAt: new Date(),
    timeTaken,
  };

  return {
    ...session,
    answers: [...session.answers, userAnswer],
    currentQuestionIndex: session.currentQuestionIndex + 1,
  };
}

export function calculateScore(session: QuizSession, questions: Question[]): number {
  let totalScore = 0;

  for (const answer of session.answers) {
    if (answer.isCorrect) {
      const question = questions.find((q) => q.id === answer.questionId);
      if (question) {
        totalScore += question.points;
      }
    }
  }

  return totalScore;
}

export function calculateMaxScore(questions: Question[]): number {
  return questions.reduce((sum, q) => sum + q.points, 0);
}

export function calculateCorrectCount(session: QuizSession): number {
  return session.answers.filter((a) => a.isCorrect).length;
}

export function calculateTimeTaken(session: QuizSession): number {
  return session.answers.reduce((sum, a) => sum + a.timeTaken, 0);
}

export function completeSession(
  session: QuizSession,
  questions: Question[],
  quizName: string,
  userId: string,
  username: string,
): QuizResult {
  const score = calculateScore(session, questions);
  const maxScore = calculateMaxScore(questions);
  const correctCount = calculateCorrectCount(session);
  const timeTaken = calculateTimeTaken(session);
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  return {
    id: generateResultId(),
    quizId: session.quizId,
    quizName,
    userId,
    username,
    score,
    maxScore,
    percentage,
    correctCount,
    totalQuestions: questions.length,
    timeTaken,
    completedAt: new Date(),
    answers: session.answers,
  };
}

export function timeoutSession(session: QuizSession): QuizSession {
  return {
    ...session,
    status: "timed_out",
  };
}

export function markSessionCompleted(session: QuizSession): QuizSession {
  return {
    ...session,
    status: "completed",
  };
}

export function updateTimeRemaining(session: QuizSession, timeRemaining: number): QuizSession {
  return {
    ...session,
    timeRemaining,
  };
}

export function hasMoreQuestions(session: QuizSession, totalQuestions: number): boolean {
  return session.currentQuestionIndex < totalQuestions;
}

export function getCurrentQuestionIndex(session: QuizSession): number {
  return session.currentQuestionIndex;
}

const STORAGE_KEY = "quiz_results";

interface SerializedUserAnswer {
  questionId: string;
  selectedOptions: string[];
  textAnswer?: string;
  isCorrect: boolean;
  answeredAt: string;
  timeTaken: number;
}

interface SerializedQuizResult {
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
  timeTaken: number;
  completedAt: string;
  answers: SerializedUserAnswer[];
}

interface QuizResultStorage {
  quizResults: SerializedQuizResult[];
}

export function serializeUserAnswer(answer: UserAnswer): SerializedUserAnswer {
  return {
    questionId: answer.questionId,
    selectedOptions: answer.selectedOptions,
    textAnswer: answer.textAnswer,
    isCorrect: answer.isCorrect,
    answeredAt: answer.answeredAt.toISOString(),
    timeTaken: answer.timeTaken,
  };
}

export function deserializeUserAnswer(serialized: SerializedUserAnswer): UserAnswer {
  return {
    questionId: serialized.questionId,
    selectedOptions: serialized.selectedOptions,
    textAnswer: serialized.textAnswer,
    isCorrect: serialized.isCorrect,
    answeredAt: new Date(serialized.answeredAt),
    timeTaken: serialized.timeTaken,
  };
}

export function serializeQuizResult(result: QuizResult): SerializedQuizResult {
  return {
    id: result.id,
    quizId: result.quizId,
    quizName: result.quizName,
    userId: result.userId,
    username: result.username,
    score: result.score,
    maxScore: result.maxScore,
    percentage: result.percentage,
    correctCount: result.correctCount,
    totalQuestions: result.totalQuestions,
    timeTaken: result.timeTaken,
    completedAt: result.completedAt.toISOString(),
    answers: result.answers.map(serializeUserAnswer),
  };
}

export function deserializeQuizResult(serialized: SerializedQuizResult): QuizResult {
  return {
    id: serialized.id,
    quizId: serialized.quizId,
    quizName: serialized.quizName,
    userId: serialized.userId,
    username: serialized.username,
    score: serialized.score,
    maxScore: serialized.maxScore,
    percentage: serialized.percentage,
    correctCount: serialized.correctCount,
    totalQuestions: serialized.totalQuestions,
    timeTaken: serialized.timeTaken,
    completedAt: new Date(serialized.completedAt),
    answers: serialized.answers.map(deserializeUserAnswer),
  };
}

function loadStorageData(): QuizResultStorage {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      return { quizResults: [] };
    }
    return JSON.parse(data) as QuizResultStorage;
  } catch {
    console.error("Failed to load quiz results from storage");
    return { quizResults: [] };
  }
}

function saveStorageData(storage: QuizResultStorage): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
  } catch (error) {
    console.error("Failed to save quiz results to storage:", error);
    if (error instanceof DOMException && error.name === "QuotaExceededError") {
      const trimmedStorage = {
        quizResults: storage.quizResults.slice(-50),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmedStorage));
    }
  }
}

export function saveResult(result: QuizResult): void {
  const storage = loadStorageData();
  const serialized = serializeQuizResult(result);
  storage.quizResults.push(serialized);
  saveStorageData(storage);
}

export function loadResults(): QuizResult[] {
  const storage = loadStorageData();
  const results = storage.quizResults.map(deserializeQuizResult);
  return sortResultsByDate(results);
}

export function getResultsByQuiz(quizId: string): QuizResult[] {
  const allResults = loadResults();
  return allResults.filter((result) => result.quizId === quizId);
}

export function getResultsByUser(userId: string): QuizResult[] {
  const allResults = loadResults();
  return allResults.filter((result) => result.userId === userId);
}

export function sortResultsByDate(results: QuizResult[]): QuizResult[] {
  return [...results].sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
}

export function getBestResult(quizId: string, userId: string): QuizResult | null {
  const quizResults = getResultsByQuiz(quizId).filter((r) => r.userId === userId);
  if (quizResults.length === 0) {
    return null;
  }
  return quizResults.reduce((best, current) =>
    current.percentage > best.percentage ? current : best,
  );
}

export function deleteResult(resultId: string): boolean {
  const storage = loadStorageData();
  const initialLength = storage.quizResults.length;
  storage.quizResults = storage.quizResults.filter((r) => r.id !== resultId);

  if (storage.quizResults.length < initialLength) {
    saveStorageData(storage);
    return true;
  }
  return false;
}

export function clearAllResults(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function getResultCount(): number {
  const storage = loadStorageData();
  return storage.quizResults.length;
}
