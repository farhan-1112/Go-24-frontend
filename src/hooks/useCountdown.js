import { useState, useEffect, useRef, useCallback } from "react";

/**
 * Hook for managing countdown timers (e.g. 429 retry-after or OTP resend cooldown).
 */
export function useCountdown(initialSeconds = 0) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const timerRef = useRef(null);

  const startCountdown = useCallback((duration) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSeconds(duration);
    timerRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const reset = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setSeconds(0);
  }, []);

  useEffect(() => {
    if (initialSeconds > 0) {
      startCountdown(initialSeconds);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [initialSeconds, startCountdown]);

  return {
    seconds,
    isActive: seconds > 0,
    startCountdown,
    reset,
  };
}

