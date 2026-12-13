import { useEffect, useRef, useState } from 'react';

/**
 * Counts down from `seconds`, resetting whenever `resetKey` changes.
 * Calls `onExpire` exactly once when it reaches zero.
 */
export function useCountdown(seconds: number, resetKey: string | number, onExpire: () => void) {
  const [secondsLeft, setSecondsLeft] = useState(seconds);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setSecondsLeft(seconds);
    expiredRef.current = false;
  }, [resetKey, seconds]);

  useEffect(() => {
    if (secondsLeft <= 0) {
      if (!expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current();
      }
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  return secondsLeft;
}
