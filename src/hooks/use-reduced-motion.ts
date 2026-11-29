import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** The system's motion setting; `unknown` until it has been read, a moment after mounting. */
export type MotionPreference = 'unknown' | 'reduced' | 'full';

export function useMotionPreference(): MotionPreference {
  const [preference, setPreference] = useState<MotionPreference>('unknown');
  useEffect(() => {
    let current = true;
    const set = (reduced: boolean) => setPreference(reduced ? 'reduced' : 'full');
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (current) set(enabled);
      })
      // Unknown: animate, as most devices do.
      .catch(() => current && set(false));
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);
  return preference;
}

/** True while the system asks for reduced motion; animations then jump to their end. */
export function useReducedMotion(): boolean {
  return useMotionPreference() === 'reduced';
}
