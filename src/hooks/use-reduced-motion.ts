import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True while the system asks for reduced motion; animations then jump to their end. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let current = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (current) setReduced(enabled);
      })
      // Unknown: animate, as most devices do.
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
