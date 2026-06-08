import { useState, useCallback, useRef, useEffect } from "react";

export interface UseQuizTimerOptions {
  initialTime: number;
  onExpire?: () => void;
  onTick?: (timeRemaining: number) => void;
  autoStart?: boolean;
}

export interface UseQuizTimerResult {
  timeRemaining: number;
  isRunning: boolean;
  isExpired: boolean;
  start: () => void;
  pause: () => void;
  reset: (newTime?: number) => void;
  formattedTime: string;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function useQuizTimer(options: UseQuizTimerOptions): UseQuizTimerResult {
  const { initialTime, onExpire, onTick, autoStart = false } = options;

  const [timeRemaining, setTimeRemaining] = useState(initialTime);
  const [isRunning, setIsRunning] = useState(autoStart);
  const [isExpired, setIsExpired] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTick);
  const timeRemainingRef = useRef(timeRemaining);
  const isExpiredRef = useRef(isExpired);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  useEffect(() => {
    timeRemainingRef.current = timeRemaining;
  }, [timeRemaining]);

  useEffect(() => {
    isExpiredRef.current = isExpired;
  }, [isExpired]);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    if (isExpiredRef.current || timeRemainingRef.current <= 0) {
      return;
    }
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    setIsRunning(false);
    clearTimer();
  }, [clearTimer]);

  const reset = useCallback(
    (newTime?: number) => {
      clearTimer();
      const resetTime = newTime ?? initialTime;
      timeRemainingRef.current = resetTime;
      isExpiredRef.current = false;
      setTimeRemaining(resetTime);
      setIsRunning(false);
      setIsExpired(false);
    },
    [clearTimer, initialTime],
  );

  useEffect(() => {
    if (!isRunning || isExpired) {
      clearTimer();
      return;
    }

    intervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        const newTime = prev - 1;

        if (onTickRef.current) {
          onTickRef.current(newTime);
        }

        if (newTime <= 0) {
          setIsRunning(false);
          setIsExpired(true);

          if (onExpireRef.current) {
            onExpireRef.current();
          }

          return 0;
        }

        return newTime;
      });
    }, 1000);

    return () => {
      clearTimer();
    };
  }, [isRunning, isExpired, clearTimer]);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  const formattedTime = formatTime(timeRemaining);

  return {
    timeRemaining,
    isRunning,
    isExpired,
    start,
    pause,
    reset,
    formattedTime,
  };
}
