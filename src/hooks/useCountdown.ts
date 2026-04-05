import { useState, useEffect, useCallback } from 'react';

export function useCountdown() {
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const start = useCallback((seconds = 60) => {
    setCountdown(seconds);
  }, []);

  const isActive = countdown > 0;

  return { countdown, start, isActive };
}
