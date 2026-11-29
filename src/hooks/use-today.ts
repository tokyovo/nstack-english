import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { localDay } from '@/progress';

/** Milliseconds from `now` to the next local midnight (a day may be 23 or 25 hours long). */
function untilMidnight(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}

/**
 * Today's local day ("YYYY-MM-DD"), read again at the next local midnight while the screen stays
 * open and whenever the app comes back to the foreground (a sleeping device runs no timers).
 */
export function useToday(): string {
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const now = new Date();
      setToday(localDay(now));
      clearTimeout(timer);
      // A timer that fires a moment early finds the same day and waits out the rest.
      timer = setTimeout(refresh, untilMidnight(now));
    };
    timer = setTimeout(refresh, untilMidnight(new Date()));
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      foreground.remove();
    };
  }, []);
  return today;
}
