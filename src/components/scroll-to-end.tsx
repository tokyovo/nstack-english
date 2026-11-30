// A scroll view whose content can ask to be scrolled to its end: an answer sheet that opens
// below the fold on a small phone (a long dialogue, a tall picture list) brings "Tiếp tục" into view.
import { createContext, useContext, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, type ScrollViewProps } from 'react-native';

import { useMotionPreference } from '@/hooks/use-reduced-motion';

/** Scrolls the nearest ScrollToEndView to its end; does nothing outside one. */
export const ScrollToEndContext = createContext<() => void>(() => {});

export function useScrollToEnd(): () => void {
  return useContext(ScrollToEndContext);
}

export function ScrollToEndView(props: ScrollViewProps) {
  const ref = useRef<ScrollViewInstance>(null);
  const motion = useMotionPreference();
  const scrollToEnd = () => ref.current?.scrollToEnd({ animated: motion === 'full' });
  return (
    <ScrollToEndContext.Provider value={scrollToEnd}>
      <ScrollView ref={ref} {...props} />
    </ScrollToEndContext.Provider>
  );
}
