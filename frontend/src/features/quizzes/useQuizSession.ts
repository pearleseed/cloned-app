import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import type { Quiz, Question, QuizSession, QuizResult } from "./quiz-types";
import {
  createSession,
  submitAnswer as submitAnswerService,
  completeSession,
  markSessionCompleted,
  timeoutSession,
  hasMoreQuestions,
  updateTimeRemaining,
} from "./quiz-persistence.service";
import { useQuizTimer } from "./useQuizTimer";

export interface UseQuizSessionOptions {
  userId?: string;
  username?: string;
  onComplete?: (result: QuizResult) => void;
  onTimeout?: () => void;
  onQuestionTimeout?: () => void;
  onTimerTick?: (timeRemaining: number) => void;
  onQuestionTimerTick?: (timeRemaining: number) => void;
}

export interface UseQuizSessionResult {
  session: QuizSession | null;
  currentQuestion: Question | null;
  isInProgress: boolean;
  isCompleted: boolean;
  result: QuizResult | null;
  startSession: () => void;
  submitAnswer: (selectedOptions: string[], textAnswer?: string) => void;
  skipQuestion: () => void;
  finishQuiz: () => QuizResult | null;
  handleTimeout: () => void;
  setTimeRemaining: (time: number) => void;
  resetSession: () => void;
  progress: {
    current: number;
    total: number;
    percentage: number;
  };
  quizTimer: {
    timeRemaining: number;
    formattedTime: string;
    isRunning: boolean;
    isExpired: boolean;
  };
  questionTimer: {
    timeRemaining: number;
    formattedTime: string;
    isRunning: boolean;
    isExpired: boolean;
  };
  hasQuizTimeLimit: boolean;
  hasQuestionTimeLimit: boolean;
}

export function useQuizSession(
  quiz: Quiz | null,
  questions: Question[],
  options: UseQuizSessionOptions = {},
): UseQuizSessionResult {
  const {
    userId = "anonymous",
    username = "Anonymous",
    onComplete,
    onTimeout,
    onQuestionTimeout,
    onTimerTick,
    onQuestionTimerTick,
  } = options;

  const [session, setSession] = useState<QuizSession | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);

  const questionStartTimeRef = useRef<number>(Date.now());
  const isHandlingTimeoutRef = useRef(false);

  const quizTimeLimit = quiz?.time_limit ?? 0;
  const hasQuizTimeLimit = quizTimeLimit > 0;

  const quizTimerResult = useQuizTimer({
    initialTime: quizTimeLimit,
    autoStart: false,
    onTick: onTimerTick,
    // Manual expiration handling avoids stale closures in effects.
    onExpire: undefined,
  });

  const currentQuestion = useMemo(() => {
    if (!session || session.status !== "in_progress") {
      return null;
    }
    return questions[session.currentQuestionIndex] ?? null;
  }, [session, questions]);

  const questionTimeLimit = currentQuestion?.timeLimit ?? 0;
  const hasQuestionTimeLimit = questionTimeLimit > 0;

  const questionTimerResult = useQuizTimer({
    initialTime: questionTimeLimit,
    autoStart: false,
    onTick: onQuestionTimerTick,
    onExpire: undefined,
  });

  const startSession = useCallback(() => {
    if (!quiz || questions.length === 0) {
      return;
    }

    const newSession = createSession(quiz.unique_key, questions, quiz.time_limit);
    setSession(newSession);
    setResult(null);

    questionStartTimeRef.current = Date.now();
    isHandlingTimeoutRef.current = false;

    if (quiz.time_limit > 0) {
      quizTimerResult.reset(quiz.time_limit);
      setTimeout(() => quizTimerResult.start(), 0);
    }

    const firstQuestion = questions[0];
    if (firstQuestion?.timeLimit && firstQuestion.timeLimit > 0) {
      questionTimerResult.reset(firstQuestion.timeLimit);
      setTimeout(() => questionTimerResult.start(), 0);
    }
  }, [quiz, questions, quizTimerResult, questionTimerResult]);

  const getTimeTaken = useCallback(() => {
    return Math.round((Date.now() - questionStartTimeRef.current) / 1000);
  }, []);

  const startNextQuestionTimer = useCallback(
    (nextQuestionIndex: number) => {
      questionStartTimeRef.current = Date.now();

      const nextQuestion = questions[nextQuestionIndex];
      if (nextQuestion?.timeLimit && nextQuestion.timeLimit > 0) {
        questionTimerResult.reset(nextQuestion.timeLimit);
        setTimeout(() => questionTimerResult.start(), 0);
      } else {
        questionTimerResult.pause();
      }
    },
    [questions, questionTimerResult],
  );

  const submitAnswer = useCallback(
    (selectedOptions: string[], textAnswer?: string) => {
      if (!session || !currentQuestion || session.status !== "in_progress") {
        return;
      }

      const timeTaken = getTimeTaken();

      const updatedSession = submitAnswerService(
        session,
        currentQuestion,
        selectedOptions,
        textAnswer,
        timeTaken,
      );

      if (!hasMoreQuestions(updatedSession, questions.length)) {
        const completedSession = markSessionCompleted(updatedSession);
        setSession(completedSession);

        quizTimerResult.pause();
        questionTimerResult.pause();

        const quizName = quiz?.name.en ?? quiz?.unique_key ?? "Quiz";
        const quizResult = completeSession(completedSession, questions, quizName, userId, username);
        setResult(quizResult);

        if (onComplete) {
          onComplete(quizResult);
        }
      } else {
        setSession(updatedSession);
        startNextQuestionTimer(updatedSession.currentQuestionIndex);
      }
    },
    [
      session,
      currentQuestion,
      questions,
      quiz,
      userId,
      username,
      onComplete,
      getTimeTaken,
      quizTimerResult,
      questionTimerResult,
      startNextQuestionTimer,
    ],
  );

  const skipQuestion = useCallback(() => {
    submitAnswer([], undefined);
  }, [submitAnswer]);

  const finishQuiz = useCallback((): QuizResult | null => {
    if (!session || !quiz) {
      return null;
    }

    quizTimerResult.pause();
    questionTimerResult.pause();

    const completedSession = markSessionCompleted(session);
    setSession(completedSession);

    const quizName = quiz.name.en ?? quiz.unique_key ?? "Quiz";
    const quizResult = completeSession(completedSession, questions, quizName, userId, username);
    setResult(quizResult);

    if (onComplete) {
      onComplete(quizResult);
    }

    return quizResult;
  }, [
    session,
    quiz,
    questions,
    userId,
    username,
    onComplete,
    quizTimerResult,
    questionTimerResult,
  ]);

  const handleTimeout = useCallback(() => {
    if (!session || !quiz || isHandlingTimeoutRef.current) {
      return;
    }

    isHandlingTimeoutRef.current = true;

    quizTimerResult.pause();
    questionTimerResult.pause();

    const timedOutSession = timeoutSession(session);
    setSession(timedOutSession);

    const quizName = quiz.name.en ?? quiz.unique_key ?? "Quiz";
    const quizResult = completeSession(timedOutSession, questions, quizName, userId, username);
    setResult(quizResult);

    if (onTimeout) {
      onTimeout();
    }

    if (onComplete) {
      onComplete(quizResult);
    }
  }, [
    session,
    quiz,
    questions,
    userId,
    username,
    onTimeout,
    onComplete,
    quizTimerResult,
    questionTimerResult,
  ]);

  const handleQuestionTimeout = useCallback(() => {
    if (!session || session.status !== "in_progress" || isHandlingTimeoutRef.current) {
      return;
    }

    if (onQuestionTimeout) {
      onQuestionTimeout();
    }

    skipQuestion();
  }, [session, onQuestionTimeout, skipQuestion]);

  useEffect(() => {
    if (quizTimerResult.isExpired && session?.status === "in_progress") {
      handleTimeout();
    }
  }, [quizTimerResult.isExpired, session?.status, handleTimeout]);

  useEffect(() => {
    if (
      questionTimerResult.isExpired &&
      session?.status === "in_progress" &&
      hasQuestionTimeLimit
    ) {
      handleQuestionTimeout();
    }
  }, [questionTimerResult.isExpired, session?.status, hasQuestionTimeLimit, handleQuestionTimeout]);

  const setTimeRemaining = useCallback(
    (time: number) => {
      if (!session) {
        return;
      }
      setSession(updateTimeRemaining(session, time));
    },
    [session],
  );

  const resetSession = useCallback(() => {
    setSession(null);
    setResult(null);
    quizTimerResult.reset();
    questionTimerResult.reset();
    isHandlingTimeoutRef.current = false;
  }, [quizTimerResult, questionTimerResult]);

  const progress = useMemo(() => {
    const current = session?.currentQuestionIndex ?? 0;
    const total = questions.length;
    const percentage = total > 0 ? Math.round((current / total) * 100) : 0;

    return { current, total, percentage };
  }, [session, questions.length]);

  const isInProgress = session?.status === "in_progress";
  const isCompleted = session?.status === "completed" || session?.status === "timed_out";

  const quizTimer = {
    timeRemaining: quizTimerResult.timeRemaining,
    formattedTime: quizTimerResult.formattedTime,
    isRunning: quizTimerResult.isRunning,
    isExpired: quizTimerResult.isExpired,
  };

  const questionTimer = {
    timeRemaining: questionTimerResult.timeRemaining,
    formattedTime: questionTimerResult.formattedTime,
    isRunning: questionTimerResult.isRunning,
    isExpired: questionTimerResult.isExpired,
  };

  return {
    session,
    currentQuestion,
    isInProgress,
    isCompleted,
    result,
    startSession,
    submitAnswer,
    skipQuestion,
    finishQuiz,
    handleTimeout,
    setTimeRemaining,
    resetSession,
    progress,
    quizTimer,
    questionTimer,
    hasQuizTimeLimit,
    hasQuestionTimeLimit,
  };
}
